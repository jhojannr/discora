import { Injectable, BadRequestException, HttpException, HttpStatus, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import OAuth from 'oauth-1.0a';
import * as crypto from 'node:crypto';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, MoreThanOrEqual, Repository } from 'typeorm';
import { ExternalAccount, ExternalAccountProvider } from '../external-accounts/entities/external-account.entity';
import { User } from '../users/entities/user.entity';
import { Artist } from '../artists/entities/artist.entity';
import { Master } from '../masters/entities/master.entity';
import { Release } from '../releases/entities/release.entity';
import { CollectionItem, CollectionItemStatus, ConditionGrade } from '../collection/entities/collection-item.entity';
import { DiscogsCollectionValuation } from './entities/discogs-collection-valuation.entity';

interface PendingOAuth { secret: string; createdAt: number }
interface DiscogsReleaseDetail {
    title?: string; country?: string; year?: number; released?: string;
    artists?: Array<{ id?: number; name?: string }>;
    labels?: Array<{ name?: string; catno?: string }>;
    formats?: Array<{ name?: string; qty?: string; text?: string; descriptions?: string[] }>;
    images?: Array<{ type?: string; uri?: string; uri150?: string }>;
    tracklist?: Array<{ position?: string; title?: string; duration?: string; type_?: string }> ;
    identifiers?: Array<{ type?: string; value?: string; description?: string }>;
    companies?: Array<{ name?: string; entity_type_name?: string; resource_url?: string }>;
    genres?: string[]; styles?: string[]; uri?: string; master_id?: number;
}
interface DiscogsCollectionPage { pagination: { pages: number }; releases: Array<{ id: number; instance_id?: number; folder_id?: number; rating?: number; date_added?: string; notes?: Array<{ value?: string }>; basic_information: { title: string; year?: number; master_id?: number; country?: string; thumb?: string; cover_image?: string; formats?: Array<{ name?: string }>; artists?: Array<{ id: number; name: string; resource_url?: string }> } }> }

@Injectable()
export class DiscogsService implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(DiscogsService.name);
    private readonly pending = new Map<string, PendingOAuth>();
    private requestQueue: Promise<void> = Promise.resolve();
    private lastDiscogsRequestAt = 0;
    private readonly detailBatchSize = 12;
    private readonly detailRefreshIntervalMs = 60 * 24 * 60 * 60 * 1000;
    private readonly marketRefreshIntervalMs = 30 * 24 * 60 * 60 * 1000;
    private readonly collectionOverlapMs = 24 * 60 * 60 * 1000;
    private readonly collectionAuditIntervalMs = 7 * 24 * 60 * 60 * 1000;
    private readonly valuationRefreshIntervalMs = 6 * 60 * 60 * 1000;
    private readonly valuationSnapshotIntervalMs = 60 * 60 * 1000;
    private readonly valuationDailySnapshotIntervalMs = 24 * 60 * 60 * 1000;
    private readonly api: AxiosInstance;
    private readonly oauth: OAuth;
    private valuationTimer?: NodeJS.Timeout;

    constructor(
        private readonly config: ConfigService,
        @InjectRepository(ExternalAccount) private readonly accounts: Repository<ExternalAccount>,
        @InjectRepository(User) private readonly users: Repository<User>,
        @InjectRepository(Artist) private readonly artists: Repository<Artist>,
        @InjectRepository(Master) private readonly masters: Repository<Master>,
        @InjectRepository(Release) private readonly releases: Repository<Release>,
        @InjectRepository(CollectionItem) private readonly items: Repository<CollectionItem>,
        @InjectRepository(DiscogsCollectionValuation) private readonly valuations: Repository<DiscogsCollectionValuation>,
    ) {
        const key = this.config.get<string>('DISCOGS_CONSUMER_KEY', '');
        const secret = this.config.get<string>('DISCOGS_CONSUMER_SECRET', '');
        this.oauth = new OAuth({ consumer: { key, secret }, signature_method: 'HMAC-SHA1', hash_function(baseString, signingKey) { return crypto.createHmac('sha1', signingKey).update(baseString).digest('base64'); } });
        this.api = axios.create({ baseURL: 'https://api.discogs.com', headers: { 'User-Agent': 'Discora/0.1.0 +https://discogs.com' } });
    }

    onModuleInit(): void {
        this.valuationTimer = setInterval(() => {
            void this.captureDailyValuations().catch((error: unknown) => {
                this.logger.error(`Falló el proceso de valoraciones diarias: ${error instanceof Error ? error.message : 'error desconocido'}`);
            });
        }, this.valuationDailySnapshotIntervalMs);
        this.valuationTimer.unref();
    }

    onModuleDestroy(): void {
        if (this.valuationTimer) clearInterval(this.valuationTimer);
    }

    private async captureDailyValuations(): Promise<void> {
        const accounts = await this.accounts.find({ where: { provider: ExternalAccountProvider.DISCOGS } });
        for (const account of accounts) {
            try {
                await this.collectionValue(account.userId);
            } catch (error) {
                this.logger.warn(`No se pudo guardar la valoración diaria de Discogs para la cuenta ${account.id}: ${error instanceof Error ? error.message : 'error desconocido'}`);
            }
        }
    }

    private requireConfig(): void { if (!this.config.get('DISCOGS_CONSUMER_KEY') || !this.config.get('DISCOGS_CONSUMER_SECRET')) throw new BadRequestException('Discogs OAuth no está configurado'); }

    async currentAccount(userId: string): Promise<{ userId: string; username: string }> {
        const account = await this.accounts.findOne({ where: { userId, provider: ExternalAccountProvider.DISCOGS } });
        if (!account?.username) throw new BadRequestException('El usuario no tiene una cuenta Discogs conectada');
        return { userId, username: account.username };
    }

    async beginOAuth(): Promise<{ authorizationUrl: string }> {
        this.requireConfig();
        const callbackUrl = this.config.getOrThrow<string>('DISCOGS_CALLBACK_URL');
        const request = await this.api.post('/oauth/request_token', null, { headers: { ...this.oauth.toHeader(this.oauth.authorize({ url: 'https://api.discogs.com/oauth/request_token', method: 'POST', data: { oauth_callback: callbackUrl } })) } });
        const values = new URLSearchParams(request.data as string);
        const token = values.get('oauth_token'); const secret = values.get('oauth_token_secret');
        if (!token || !secret) throw new BadRequestException('Discogs no devolvió un request token válido');
        this.pending.set(token, { secret, createdAt: Date.now() });
        return { authorizationUrl: `https://www.discogs.com/oauth/authorize?oauth_token=${encodeURIComponent(token)}` };
    }

    async completeOAuth(token: string, verifier: string): Promise<User> {
        const pending = this.pending.get(token); if (!pending || Date.now() - pending.createdAt >  tenMinutes) throw new BadRequestException('La autorización de Discogs expiró');
        this.pending.delete(token);
        const access = await this.api.post('/oauth/access_token', null, { headers: { ...this.oauth.toHeader(this.oauth.authorize({ url: 'https://api.discogs.com/oauth/access_token', method: 'POST', data: { oauth_token: token, oauth_verifier: verifier } }, { key: token, secret: pending.secret })) } });
        const values = new URLSearchParams(access.data as string); const accessToken = values.get('oauth_token'); const accessSecret = values.get('oauth_token_secret');
        if (!accessToken || !accessSecret) throw new BadRequestException('Discogs no devolvió credenciales de acceso');
        const identity = await this.request('/oauth/identity', { key: accessToken, secret: accessSecret }) as { id: number; username: string };
        let account = await this.accounts.findOne({ where: { provider: ExternalAccountProvider.DISCOGS, providerUserId: String(identity.id) } });
        const user = account ? await this.users.findOneByOrFail({ id: account.userId }) : await this.users.save(this.users.create({ email: null, passwordHash: null, displayName: identity.username, avatarUrl: null, emailVerifiedAt: null, isActive: true }));
        if (!account) account = this.accounts.create({ userId: user.id, provider: ExternalAccountProvider.DISCOGS, providerUserId: String(identity.id), username: identity.username, accessToken, refreshToken: accessSecret, expiresAt: null });
        else Object.assign(account, { userId: user.id, username: identity.username, accessToken, refreshToken: accessSecret });
        await this.accounts.save(account);
        return user;
    }

    async importCollection(userId: string): Promise<{ imported: number; updated: number; scanned: number }> {
        const account = await this.accounts.createQueryBuilder('account').addSelect(['account.accessToken', 'account.refreshToken']).where('account.userId = :userId', { userId }).andWhere('account.provider = :provider', { provider: ExternalAccountProvider.DISCOGS }).getOne();
        if (!account?.username || !account.accessToken || !account.refreshToken) throw new BadRequestException('El usuario no tiene una cuenta Discogs conectada');
        const token = { key: account.accessToken, secret: account.refreshToken };
        let page = 1; let totalPages = 1; let imported = 0; let updated = 0; let scanned = 0;
        const cursor = account.collectionAddedCursor ? new Date(account.collectionAddedCursor) : null;
        const needsAudit = !account.lastCollectionAuditAt || Date.now() - new Date(account.lastCollectionAuditAt).getTime() >= this.collectionAuditIntervalMs;
        const fullAudit = !cursor || Number.isNaN(cursor.getTime()) || needsAudit;
        const overlapCutoff = cursor && !Number.isNaN(cursor.getTime()) ? cursor.getTime() - this.collectionOverlapMs : 0;
        let newestAddedAt = cursor?.getTime() ?? 0;
        let reachedOlderEntries = false;
        do {
            const result = await this.request(`/users/${encodeURIComponent(account.username)}/collection/folders/0/releases`, token, {
                page,
                per_page: 100,
                sort: 'added',
                sort_order: 'desc',
            }) as DiscogsCollectionPage;
            totalPages = result.pagination.pages;
            const releases = result.releases ?? [];
            for (const entry of releases) {
                scanned++;
                const addedAt = entry.date_added ? new Date(entry.date_added).getTime() : Number.NaN;
                if (Number.isFinite(addedAt)) {
                    newestAddedAt = Math.max(newestAddedAt, addedAt);
                    if (!fullAudit && addedAt < overlapCutoff) reachedOlderEntries = true;
                }
                const release = await this.upsertRelease(entry);
                const discogsAddedAt = entry.date_added;
                const importedAt = discogsAddedAt ? new Date(discogsAddedAt) : undefined;
                const instanceId = entry.instance_id == null ? IsNull() : entry.instance_id;
                const exists = await this.items.findOne({ where: { userId, releaseId: release.id, discogsInstanceId: instanceId } });
                if (!exists) {
                    await this.items.save(this.items.create({ userId, releaseId: release.id, discogsInstanceId: entry.instance_id ?? null, discogsFolderId: entry.folder_id ?? 0, discogsRating: entry.rating ?? null, discogsNotes: entry.notes?.map((note: { value?: string }) => note.value ?? '').filter(Boolean).join('\n') || null, mediaCondition: ConditionGrade.VG_PLUS, sleeveCondition: ConditionGrade.VG_PLUS, purchasePrice: null, purchaseCurrency: 'COP', purchaseDate: null, purchaseLocation: null, notes: null, status: CollectionItemStatus.OWNED, ...(importedAt && !Number.isNaN(importedAt.getTime()) ? { createdAt: importedAt } : {}) })); imported++;
                } else {
                    let changed = false;
                    if (exists.discogsFolderId !== (entry.folder_id ?? 0)) { exists.discogsFolderId = entry.folder_id ?? 0; changed = true; }
                    if (exists.discogsRating !== (entry.rating ?? null)) { exists.discogsRating = entry.rating ?? null; changed = true; }
                    const notes = entry.notes?.map((note: { value?: string }) => note.value ?? '').filter(Boolean).join('\n') || null;
                    if (exists.discogsNotes !== notes) { exists.discogsNotes = notes; changed = true; }
                    if (importedAt && !Number.isNaN(importedAt.getTime()) && exists.discogsInstanceId !== null && exists.createdAt?.getTime() !== importedAt.getTime()) { exists.createdAt = importedAt; changed = true; }
                    if (changed) { await this.items.save(exists); updated++; }
                }
            }
            page++;
        } while (page <= totalPages && !reachedOlderEntries);
        // Persist the cursor only after every page in this pass completed successfully.
        if (newestAddedAt > 0) account.collectionAddedCursor = new Date(newestAddedAt);
        if (fullAudit) account.lastCollectionAuditAt = new Date();
        await this.accounts.save(account);
        return { imported, updated, scanned };
    }

    async syncCollectionDetails(userId: string): Promise<{ processed: number; remaining: number }> {
        const account = await this.accounts.createQueryBuilder('account').addSelect(['account.accessToken', 'account.refreshToken']).where('account.userId = :userId', { userId }).andWhere('account.provider = :provider', { provider: ExternalAccountProvider.DISCOGS }).getOne();
        if (!account?.accessToken || !account.refreshToken) throw new BadRequestException('El usuario no tiene una cuenta Discogs conectada');
        const staleBefore = new Date(Date.now() - this.detailRefreshIntervalMs);
        const marketStaleBefore = new Date(Date.now() - this.marketRefreshIntervalMs);
        const query = () => this.releases.createQueryBuilder('release')
            .innerJoin('collection_items', 'item', 'item."releaseId" = release.id')
            .where('item."userId" = :userId', { userId })
            .andWhere('(release."discogsSyncedAt" IS NULL OR release."discogsSyncedAt" < :staleBefore OR release."marketStatsSyncedAt" IS NULL OR release."marketStatsSyncedAt" < :marketStaleBefore)', { staleBefore, marketStaleBefore })
            .distinct(true);
        const releases = await query()
            .orderBy('release."discogsSyncedAt"', 'ASC', 'NULLS FIRST')
            .addOrderBy('release."marketStatsSyncedAt"', 'ASC', 'NULLS FIRST')
            .addOrderBy('release."discogsId"', 'ASC')
            .take(this.detailBatchSize).getMany();
        const token = { key: account.accessToken, secret: account.refreshToken };
        let processed = 0;
        for (const release of releases) {
            const refreshDetails = !release.discogsSyncedAt || release.discogsSyncedAt < staleBefore;
            const refreshMarket = !release.marketStatsSyncedAt || release.marketStatsSyncedAt < marketStaleBefore;
            if (refreshDetails) await this.syncReleaseDetails(release, token);
            if (refreshMarket) await this.syncReleaseMarketStats(release, token);
            processed++;
        }
        const remaining = await query().getCount();
        return { processed, remaining };
    }

    private async syncReleaseDetails(release: Release, token: { key: string; secret: string }): Promise<boolean> {
        const detail = await this.request(`/releases/${release.discogsId}`, token) as DiscogsReleaseDetail;
        const identifiers = detail.identifiers ?? [];
        const matrices = identifiers.filter((entry) => /matrix|runout/i.test(`${entry.type ?? ''} ${entry.description ?? ''}`) && entry.value?.trim());
        const sideA = matrices.find((entry) => /(?:side|lado)\s*a|(?:^|[- ])a[1-9]?(?:$|[- ])/i.test(`${entry.description ?? ''} ${entry.value ?? ''}`));
        const sideB = matrices.find((entry) => /(?:side|lado)\s*b|(?:^|[- ])b[1-9]?(?:$|[- ])/i.test(`${entry.description ?? ''} ${entry.value ?? ''}`));
        const companies = detail.companies ?? [];
        const masteredBy = companies.find((entry) => /mastered|mastering/i.test(entry.entity_type_name ?? ''));
        const pressedBy = companies.find((entry) => /pressed|pressing/i.test(entry.entity_type_name ?? ''));
        const labels = detail.labels ?? [];
        const barcode = identifiers.find((entry) => /barcode/i.test(entry.type ?? '') && entry.value?.trim())?.value ?? null;
        const cover = detail.images?.find((image) => image.type === 'primary' && image.uri)?.uri ?? detail.images?.find((image) => image.uri)?.uri;
        Object.assign(release, {
            title: detail.title || release.title,
            country: detail.country || release.country,
            year: detail.year || release.year,
            artistName: detail.artists?.map((artist) => artist.name).filter(Boolean).join(', ') || release.artistName,
            artistDiscogsId: detail.artists?.[0]?.id ?? release.artistDiscogsId,
            format: this.mapFormat(detail.formats?.[0]?.name) || release.format,
            label: labels.map((entry) => entry.name).filter(Boolean).join(' / ') || release.label,
            catalogNumber: labels.map((entry) => entry.catno).filter(Boolean).join(' / ') || release.catalogNumber,
            barcode: barcode || release.barcode,
            imageUrl: cover || release.imageUrl,
            uri: detail.uri || release.uri,
            tracklist: (detail.tracklist ?? []).map((track) => ({ position: track.position, title: track.title || '', duration: track.duration, type: track.type_ })),
            genres: [...new Set(detail.genres ?? [])],
            styles: [...new Set(detail.styles ?? [])],
            formatDetails: detail.formats ?? [],
            discogsIdentifiers: identifiers,
            matrixRunoutA: sideA?.value ?? (sideB ? release.matrixRunoutA : matrices[0]?.value ?? release.matrixRunoutA),
            matrixRunoutB: sideB?.value ?? (sideA ? matrices.find((entry) => entry !== sideA)?.value : matrices[1]?.value) ?? release.matrixRunoutB,
            masteringLab: masteredBy?.name ?? release.masteringLab,
            pressingPlant: pressedBy?.name ?? release.pressingPlant,
            discogsSyncedAt: new Date()
        });
        await this.releases.save(release);
        return true;
    }

    private async syncReleaseMarketStats(release: Release, token: { key: string; secret: string }): Promise<void> {
        const stats = await this.request(`/marketplace/stats/${release.discogsId}`, token) as {
            lowest_price?: { value?: number; currency?: string } | null;
        };
        const lowest = stats.lowest_price;
        if (lowest && typeof lowest.value === 'number' && Number.isFinite(lowest.value)) {
            release.marketLow = lowest.value.toFixed(2);
            // Collection screens already consume marketValue as the current per-edition
            // Discogs estimate; keep it populated with the real lowest live listing.
            release.marketValue = lowest.value.toFixed(2);
            if (typeof lowest.currency === 'string' && lowest.currency.trim()) {
                release.marketCurrency = lowest.currency.trim().slice(0, 3).toUpperCase();
            }
        } else {
            // Discogs returns null when no marketplace copy is currently listed.
            release.marketLow = null;
            release.marketValue = null;
        }
        // /marketplace/stats only provides the current lowest listing price. It does not
        // provide sale median/high values, so those fields are deliberately not fabricated.
        release.marketStatsSyncedAt = new Date();
        await this.releases.save(release);
    }

    async collectionValue(userId: string): Promise<{ minimum: number | null; median: number | null; maximum: number | null; currency: string | null }> {
        const account = await this.accounts.createQueryBuilder('account').addSelect(['account.accessToken', 'account.refreshToken']).where('account.userId = :userId', { userId }).andWhere('account.provider = :provider', { provider: ExternalAccountProvider.DISCOGS }).getOne();
        if (!account?.username || !account.accessToken || !account.refreshToken) throw new BadRequestException('El usuario no tiene una cuenta Discogs conectada');
        const latest = await this.valuations.findOne({ where: { externalAccountId: account.id }, order: { recordedAt: 'DESC' } });
        const now = Date.now();
        if (latest && now - latest.recordedAt.getTime() < this.valuationRefreshIntervalMs) {
            return { minimum: latest.minimum == null ? null : Number(latest.minimum), median: latest.median == null ? null : Number(latest.median), maximum: latest.maximum == null ? null : Number(latest.maximum), currency: latest.currency };
        }
        const result = await this.request(`/users/${encodeURIComponent(account.username)}/collection/value`, { key: account.accessToken, secret: account.refreshToken }) as { minimum?: string | number; median?: string | number; maximum?: string | number };
        const parseMoney = (value: unknown): { amount: number | null; currency: string | null } => { const text = String(value ?? '').trim(); const symbol = text.match(/[$€£¥]/)?.[0]; const normalized = text.replace(/[^0-9,.-]/g, '').replace(/,(?=\d{3}(?:\D|$))/g, '').replace(',', '.'); const amount = normalized ? Number(normalized) : Number.NaN; const currency = symbol === '$' ? 'USD' : symbol === '€' ? 'EUR' : symbol === '£' ? 'GBP' : symbol === '¥' ? 'JPY' : null; return { amount: Number.isFinite(amount) ? amount : null, currency }; };
        const minimum = parseMoney(result.minimum); const median = parseMoney(result.median); const maximum = parseMoney(result.maximum);
        const currency = minimum.currency || median.currency || maximum.currency || latest?.currency || null;
        const storedAmount = (value: string | null) => value == null ? null : Number(value).toFixed(2);
        const currentAmount = (value: number | null) => value == null ? null : value.toFixed(2);
        const changed = !latest || latest.currency !== currency || storedAmount(latest.minimum) !== currentAmount(minimum.amount) || storedAmount(latest.median) !== currentAmount(median.amount) || storedAmount(latest.maximum) !== currentAmount(maximum.amount);
        if (!latest || now - latest.recordedAt.getTime() >= this.valuationDailySnapshotIntervalMs || (changed && now - latest.recordedAt.getTime() >= this.valuationSnapshotIntervalMs)) {
            await this.valuations.save(this.valuations.create({ externalAccountId: account.id, minimum: minimum.amount?.toFixed(2) ?? null, median: median.amount?.toFixed(2) ?? null, maximum: maximum.amount?.toFixed(2) ?? null, currency }));
        }
        return { minimum: minimum.amount, median: median.amount, maximum: maximum.amount, currency };
    }

    async collectionValueHistory(userId: string): Promise<Array<{ minimum: number | null; median: number | null; maximum: number | null; currency: string | null; recordedAt: string }>> {
        const account = await this.accounts.findOne({ where: { userId, provider: ExternalAccountProvider.DISCOGS } });
        if (!account) throw new BadRequestException('El usuario no tiene una cuenta Discogs conectada');
        const from = new Date(Date.now() - 5 * 365 * 24 * 60 * 60 * 1000);
        const rows = await this.valuations.find({ where: { externalAccountId: account.id, recordedAt: MoreThanOrEqual(from) }, order: { recordedAt: 'ASC' }, take: 2500 });
        return rows.map((row) => ({ minimum: row.minimum == null ? null : Number(row.minimum), median: row.median == null ? null : Number(row.median), maximum: row.maximum == null ? null : Number(row.maximum), currency: row.currency, recordedAt: row.recordedAt.toISOString() }));
    }

    async artistImage(userId: string, discogsArtistId: number): Promise<{ imageUrl: string | null }> {
        if (!Number.isInteger(discogsArtistId) || discogsArtistId <= 0) throw new BadRequestException('ID de artista Discogs inválido');
        const account = await this.accounts.createQueryBuilder('account').addSelect(['account.accessToken', 'account.refreshToken']).where('account.userId = :userId', { userId }).andWhere('account.provider = :provider', { provider: ExternalAccountProvider.DISCOGS }).getOne();
        if (!account?.accessToken || !account.refreshToken) throw new BadRequestException('El usuario no tiene una cuenta Discogs conectada');
        const existing = await this.artists.findOne({ where: { discogsId: discogsArtistId } });
        if (existing?.imageUrl) return { imageUrl: existing.imageUrl };
        const profile = await this.request(`/artists/${discogsArtistId}`, { key: account.accessToken, secret: account.refreshToken }) as { name?: string; realname?: string; profile?: string; uri?: string; images?: Array<{ type?: string; uri?: string; uri150?: string }> };
        const images = profile.images ?? [];
        const imageUrl = images.find((image) => image.type === 'primary' && image.uri)?.uri ?? images.find((image) => image.uri)?.uri ?? null;
        const artist = existing ?? this.artists.create({ discogsId: discogsArtistId, name: profile.name ?? `Discogs artist ${discogsArtistId}`, realName: profile.realname ?? null, profile: profile.profile ?? null, uri: profile.uri ?? `https://www.discogs.com/artist/${discogsArtistId}`, imageUrl });
        if (existing) Object.assign(artist, { name: profile.name ?? artist.name, realName: profile.realname ?? artist.realName, profile: profile.profile ?? artist.profile, uri: profile.uri ?? artist.uri, imageUrl: imageUrl ?? artist.imageUrl });
        const saved = await this.artists.save(artist);
        return { imageUrl: saved.imageUrl };
    }

    async syncReleaseCollection(userId: string, discogsReleaseId: number): Promise<{ created: number; updated: number }> {
        if (!Number.isInteger(discogsReleaseId) || discogsReleaseId <= 0) throw new BadRequestException('Release ID de Discogs inválido');
        const account = await this.accounts.createQueryBuilder('account').addSelect(['account.accessToken', 'account.refreshToken']).where('account.userId = :userId', { userId }).andWhere('account.provider = :provider', { provider: ExternalAccountProvider.DISCOGS }).getOne();
        if (!account?.username || !account.accessToken || !account.refreshToken) throw new BadRequestException('El usuario no tiene una cuenta Discogs conectada');
        const release = await this.releases.findOne({ where: { discogsId: discogsReleaseId } });
        if (!release) throw new BadRequestException('El release aún no existe en Discora; importa la colección primero');
        await this.syncReleaseMarketStats(release, { key: account.accessToken, secret: account.refreshToken });
        const result = await this.request(`/users/${encodeURIComponent(account.username)}/collection/releases/${discogsReleaseId}`, { key: account.accessToken, secret: account.refreshToken }) as { releases?: DiscogsCollectionPage['releases'] } | DiscogsCollectionPage['releases'];
        const entries = Array.isArray(result) ? result : result.releases ?? [];
        let created = 0; let updated = 0;
        for (const entry of entries) {
            const instanceId = entry.instance_id == null ? null : Number(entry.instance_id);
            const item = await this.items.findOne({ where: { userId, releaseId: release.id, discogsInstanceId: instanceId == null ? IsNull() : instanceId } });
            const discogsAddedAt = (entry as typeof entry & { date_added?: string }).date_added;
            const importedAt = discogsAddedAt ? new Date(discogsAddedAt) : undefined;
            if (item) { Object.assign(item, { discogsFolderId: entry.folder_id ?? item.discogsFolderId, discogsRating: entry.rating ?? item.discogsRating, discogsNotes: entry.notes?.map((note: { value?: string }) => note.value ?? '').filter(Boolean).join('\n') || item.discogsNotes }); if (importedAt && !Number.isNaN(importedAt.getTime()) && item.discogsInstanceId !== null) item.createdAt = importedAt; await this.items.save(item); updated++; }
            else { await this.items.save(this.items.create({ userId, releaseId: release.id, discogsInstanceId: instanceId, discogsFolderId: entry.folder_id ?? 0, discogsRating: entry.rating ?? null, discogsNotes: entry.notes?.map((note: { value?: string }) => note.value ?? '').filter(Boolean).join('\n') || null, mediaCondition: ConditionGrade.VG_PLUS, sleeveCondition: ConditionGrade.VG_PLUS, purchasePrice: null, purchaseCurrency: 'COP', purchaseDate: null, purchaseLocation: null, notes: null, status: CollectionItemStatus.OWNED, ...(importedAt && !Number.isNaN(importedAt.getTime()) ? { createdAt: importedAt } : {}) })); created++; }
        }
        return { created, updated };
    }

    private async upsertRelease(entry: DiscogsCollectionPage['releases'][number]): Promise<Release> {
        const info = entry.basic_information;
        const artistName = info.artists?.map((artist) => artist.name).filter(Boolean).join(', ') ?? null;
        const artistDiscogsId = info.artists?.[0]?.id ?? null;
        const imageUrl = info.cover_image ?? info.thumb ?? null;
        const labels = (info as typeof info & { labels?: Array<{ name?: string; catno?: string }> }).labels ?? [];
        const label = labels.map((item) => item.name).filter(Boolean).join(' / ') || null;
        const catalogNumber = labels.map((item) => item.catno).filter(Boolean).join(' / ') || null;
        let release = await this.releases.findOne({ where: { discogsId: entry.id } });
        if (!release) {
            release = this.releases.create({ discogsId: entry.id, title: info.title, country: info.country ?? null, year: info.year ?? null, format: this.mapFormat(info.formats?.[0]?.name), label, artistName, artistDiscogsId, catalogNumber, barcode: null, tracklist: null, genres: [], styles: [], formatDetails: null, discogsIdentifiers: null, uri: `https://www.discogs.com/release/${entry.id}`, imageUrl, artistImageUrl: null, marketValue: null, marketCurrency: null, masterId: null, matrixRunoutA: null, matrixRunoutB: null, masteringLab: null, pressingPlant: null, discogsSyncedAt: null, marketStatsSyncedAt: null });
            return this.releases.save(release);
        }
        const updates: Partial<Release> = {
            title: info.title,
            country: info.country ?? release.country,
            year: info.year ?? release.year,
            format: this.mapFormat(info.formats?.[0]?.name),
            artistName: artistName ?? release.artistName,
            artistDiscogsId: artistDiscogsId ?? release.artistDiscogsId,
            imageUrl: imageUrl ?? release.imageUrl,
            label: label ?? release.label,
            catalogNumber: catalogNumber ?? release.catalogNumber
        };
        let changed = false;
        for (const [key, value] of Object.entries(updates) as Array<[keyof Release, Release[keyof Release]]>) {
            if (value !== null && value !== undefined && release[key] !== value) {
                (release as unknown as Record<string, unknown>)[key] = value;
                changed = true;
            }
        }
        return changed ? this.releases.save(release) : release;
    }
    private mapFormat(value?: string): string { return value?.trim() || 'Other'; }
    private async request(path: string, token: { key: string; secret: string }, params?: Record<string, string | number>): Promise<unknown> {
        const url = `https://api.discogs.com${path}`; const data = params ?? {}; const auth = this.oauth.authorize({ url, method: 'GET', data }, token);
        const perform = async () => {
            const wait = Math.max(0, 1100 - (Date.now() - this.lastDiscogsRequestAt));
            if (wait) await new Promise((resolve) => setTimeout(resolve, wait));
            this.lastDiscogsRequestAt = Date.now();
            return this.api.get<unknown>(path, { params, headers: this.oauth.toHeader(auth) as unknown as Record<string, string> });
        };
        const queued = this.requestQueue.then(perform);
        this.requestQueue = queued.then(() => undefined, () => undefined);
        try { return (await queued).data; }
        catch (error: unknown) {
            if (axios.isAxiosError(error)) { const status = error.response?.status; const detail = status === 429 ? 'Límite de solicitudes alcanzado' : typeof error.response?.data?.message === 'string' ? error.response.data.message : 'Discogs rechazó la solicitud'; if (status === 429) throw new HttpException(`Discogs respondió 429: ${detail}`, HttpStatus.TOO_MANY_REQUESTS); throw new BadRequestException(`Discogs respondió ${status ?? 'sin estado'}: ${detail}`); }
            throw error;
        }
    }

}

const tenMinutes = 10 * 60 * 1000;
