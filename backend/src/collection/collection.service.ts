import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateCollectionItemDto } from './dto/create-collection-item.dto';
import { UpdateCollectionItemDto } from './dto/update-collection-item.dto';
import { CollectionItem } from './entities/collection-item.entity';
import { Artist } from '../artists/entities/artist.entity';
import { formatCategory, formatCategorySql } from './format-category';
@Injectable()
export class CollectionService {
    constructor(@InjectRepository(CollectionItem) private readonly repository: Repository<CollectionItem>) {}
    async create(dto: CreateCollectionItemDto): Promise<CollectionItem> {
        return this.repository.save(this.repository.create({ ...dto, purchasePrice: dto.purchasePrice?.toFixed(2) ?? null, shippingCost: dto.shippingCost?.toFixed(2) ?? null, taxes: dto.taxes?.toFixed(2) ?? null, customsFees: dto.customsFees?.toFixed(2) ?? null, additionalCosts: dto.additionalCosts?.toFixed(2) ?? null, currentValue: dto.currentValue?.toFixed(2) ?? null, purchaseCurrency: dto.purchaseCurrency?.toUpperCase() ?? 'COP', valueCurrency: dto.valueCurrency?.toUpperCase() ?? dto.purchaseCurrency?.toUpperCase() ?? 'COP', purchaseDate: dto.purchaseDate ?? null, purchaseLocation: dto.purchaseLocation ?? null, notes: dto.notes ?? null }));
    }
    async findByUser(userId: string, filters: { page: number; limit: number; format?: string; country?: string; condition?: string; status?: string; location?: string; search?: string; sort?: string; sealed?: string; favorite?: string; artist?: string; year?: number; decade?: number; label?: string; purchaseDateFrom?: string; purchaseDateTo?: string; minPrice?: number; maxPrice?: number; minValue?: number; maxValue?: number }): Promise<{ data: CollectionItem[]; total: number; page: number; limit: number }> {
        const query = this.repository.createQueryBuilder('item').leftJoinAndSelect('item.release', 'release').where('item.userId = :userId', { userId });
        if (filters.format) query.andWhere(`${formatCategorySql('release.format')} = :format`, { format: formatCategory(filters.format) });
        if (filters.country) query.andWhere('LOWER(release.country) = LOWER(:country)', { country: filters.country });
        if (filters.condition) query.andWhere('(item.mediaCondition = :condition OR item.sleeveCondition = :condition)', { condition: filters.condition });
        if (filters.status) query.andWhere('item.status = :status', { status: filters.status });
        if (filters.location) query.andWhere('LOWER(item.purchaseLocation) LIKE LOWER(:location)', { location: `%${filters.location}%` });
        if (filters.search) query.andWhere('(LOWER(release.title) LIKE LOWER(:search) OR LOWER(release.catalogNumber) LIKE LOWER(:search) OR LOWER(release.label) LIKE LOWER(:search) OR LOWER(release."artistName") LIKE LOWER(:search) OR LOWER(release.country) LIKE LOWER(:search) OR LOWER(release.format) LIKE LOWER(:search) OR LOWER(release.barcode) LIKE LOWER(:search) OR LOWER(release."matrixRunoutA") LIKE LOWER(:search) OR LOWER(release."matrixRunoutB") LIKE LOWER(:search) OR CAST(release.year AS text) LIKE :search)', { search: `%${filters.search}%` });
        if (filters.artist) query.andWhere('LOWER(release."artistName") = LOWER(:artist)', { artist: filters.artist.trim() });
        if (filters.year !== undefined) query.andWhere('release.year = :year', { year: filters.year });
        if (filters.decade !== undefined) query.andWhere('release.year >= :decade AND release.year < :nextDecade', { decade: filters.decade, nextDecade: filters.decade + 10 });
        if (filters.label) query.andWhere('LOWER(release.label) LIKE LOWER(:label)', { label: `%${filters.label}%` });
        if (filters.sealed) query.andWhere('item."sealedStatus" = :sealed', { sealed: filters.sealed });
        if (filters.favorite === 'true') query.andWhere('item."isFavorite" = true');
        if (filters.minPrice !== undefined) query.andWhere('item."purchasePrice" >= :minPrice', { minPrice: filters.minPrice });
        if (filters.maxPrice !== undefined) query.andWhere('item."purchasePrice" <= :maxPrice', { maxPrice: filters.maxPrice });
        if (filters.purchaseDateFrom) query.andWhere('item."purchaseDate" >= :purchaseDateFrom', { purchaseDateFrom: filters.purchaseDateFrom });
        if (filters.purchaseDateTo) query.andWhere('item."purchaseDate" <= :purchaseDateTo', { purchaseDateTo: filters.purchaseDateTo });
        const valueSql = 'COALESCE(item."currentValue", release."marketMedian", release."marketValue")';
        if (filters.minValue !== undefined) query.andWhere(`${valueSql} >= :minValue`, { minValue: filters.minValue });
        if (filters.maxValue !== undefined) query.andWhere(`${valueSql} <= :maxValue`, { maxValue: filters.maxValue });
        const sortMap: Record<string, { column: string; direction: 'ASC' | 'DESC' }> = {
            created: { column: 'item.createdAt', direction: 'DESC' }, createdOldest: { column: 'item.createdAt', direction: 'ASC' },
            title: { column: 'release.title', direction: 'ASC' }, titleDesc: { column: 'release.title', direction: 'DESC' },
            artist: { column: 'release."artistName"', direction: 'ASC' }, artistDesc: { column: 'release."artistName"', direction: 'DESC' },
            year: { column: 'release.year', direction: 'DESC' }, yearAsc: { column: 'release.year', direction: 'ASC' },
            price: { column: 'item.purchasePrice', direction: 'DESC' }, priceAsc: { column: 'item.purchasePrice', direction: 'ASC' },
            value: { column: valueSql, direction: 'DESC' }, valueAsc: { column: valueSql, direction: 'ASC' },
            purchaseDate: { column: 'item."purchaseDate"', direction: 'DESC' }, purchaseDateAsc: { column: 'item."purchaseDate"', direction: 'ASC' },
            condition: { column: `CASE item."mediaCondition" WHEN 'MINT' THEN 1 WHEN 'NM' THEN 2 WHEN 'VG+' THEN 3 WHEN 'VG' THEN 4 WHEN 'G+' THEN 5 WHEN 'G' THEN 6 WHEN 'FAIR' THEN 7 ELSE 8 END`, direction: 'ASC' },
            conditionDesc: { column: `CASE item."mediaCondition" WHEN 'MINT' THEN 1 WHEN 'NM' THEN 2 WHEN 'VG+' THEN 3 WHEN 'VG' THEN 4 WHEN 'G+' THEN 5 WHEN 'G' THEN 6 WHEN 'FAIR' THEN 7 ELSE 8 END`, direction: 'DESC' }
        };
        const order = sortMap[filters.sort || 'created'] || sortMap.created!;
        const page = Math.max(filters.page, 1); const limit = Math.min(Math.max(filters.limit, 1), 100); const [data, total] = await query.orderBy(order.column, order.direction).skip((page - 1) * limit).take(limit).getManyAndCount(); return { data, total, page, limit };
    }
    async summary(userId: string) {
        const items = await this.repository.find({ where: { userId }, relations: { release: true } });
        const formats = [...new Set(items.map((item) => item.release?.format).filter(Boolean).map((format) => formatCategory(format)))];
        const countries = [...new Set(items.map((item) => item.release?.country).filter(Boolean))];
        const formatCounts = new Map<string, number>();
        const countryCounts = new Map<string, number>();
        const investments = new Map<string, number>();
        for (const item of items) {
            const format = item.release?.format ? formatCategory(item.release.format) : null;
            const country = item.release?.country?.trim() || null;
            if (format) formatCounts.set(format, (formatCounts.get(format) || 0) + 1);
            if (country) countryCounts.set(country, (countryCounts.get(country) || 0) + 1);
            const costFields = [item.purchasePrice, item.shippingCost, item.taxes, item.customsFees, item.additionalCosts];
            if (costFields.some((amount) => amount !== null && amount !== undefined)) {
                const currency = (item.purchaseCurrency || 'COP').toUpperCase();
                const cost = costFields.reduce((sum, amount) => sum + Number(amount || 0), 0);
                investments.set(currency, (investments.get(currency) || 0) + cost);
            }
        }
        const recentAdditions = [...items]
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
            .slice(0, 4)
            .map((item) => ({ id: item.id, title: item.release?.title || 'Sin título', format: item.release?.format ? formatCategory(item.release.format) : 'OTHER', country: item.release?.country || null, year: item.release?.year || null, createdAt: item.createdAt, location: item.purchaseLocation || null }));
        const values = items.map((item) => Number(item.currentValue || item.release?.marketMedian || item.release?.marketValue || 0)).filter((value) => value > 0);
        const totalInvested = [...investments.values()].reduce((sum, value) => sum + value, 0);
        const estimatedValue = values.reduce((sum, value) => sum + value, 0);
        return {
            totalCopies: items.length,
            totalInvested,
            investmentByCurrency: [...investments].map(([currency, amount]) => ({ currency, amount })).sort((a, b) => a.currency.localeCompare(b.currency)),
            estimatedValue,
            minValue: values.length ? Math.min(...values) : null,
            averageValue: values.length ? estimatedValue / values.length : null,
            maxValue: values.length ? Math.max(...values) : null,
            formats,
            countries,
            formatDistribution: [...formatCounts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
            countryDistribution: [...countryCounts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
            recentAdditions,
            lastUpdatedAt: new Date().toISOString()
        };
    }
    async artists(userId: string) {
        const rows = await this.repository.createQueryBuilder('item')
            .innerJoin('item.release', 'release')
            .leftJoin(Artist, 'artist', 'artist.discogsId = release."artistDiscogsId"')
            .select('COALESCE(release."artistName", :unknown)', 'name')
            .addSelect('MAX(COALESCE(artist."imageUrl", release."artistImageUrl"))', 'imageUrl')
            .addSelect(`(SELECT r2."imageUrl" FROM collection_items ci2 INNER JOIN releases r2 ON r2.id = ci2."releaseId" WHERE ci2."userId" = item."userId" AND r2."artistName" = release."artistName" AND r2."imageUrl" IS NOT NULL ORDER BY ci2."createdAt" DESC LIMIT 1)`, 'bannerUrl')
            .addSelect('MAX(release."artistDiscogsId")', 'discogsId')
            .addSelect('COUNT(item.id)', 'copiesCount')
            .addSelect('COUNT(DISTINCT item."releaseId")', 'releasesCount')
            .addSelect('COUNT(DISTINCT release.format)', 'formatsCount')
            .addSelect(`COALESCE((SELECT SUM(COALESCE(ci3."purchasePrice", 0) + COALESCE(ci3."shippingCost", 0) + COALESCE(ci3."taxes", 0) + COALESCE(ci3."customsFees", 0) + COALESCE(ci3."additionalCosts", 0)) FROM collection_items ci3 INNER JOIN releases r3 ON r3.id = ci3."releaseId" WHERE ci3."userId" = item."userId" AND r3."artistName" = release."artistName"), 0)`, 'totalInvested')
            .addSelect(`(SELECT SUM(COALESCE(r3."marketMedian", r3."marketValue")::numeric) FROM collection_items ci3 INNER JOIN releases r3 ON r3.id = ci3."releaseId" WHERE ci3."userId" = item."userId" AND r3."artistName" = release."artistName" AND COALESCE(r3."marketMedian", r3."marketValue") IS NOT NULL)`, 'discogsMarketValue')
            .addSelect(`(SELECT MAX(ci3."purchaseCurrency") FROM collection_items ci3 INNER JOIN releases r3 ON r3.id = ci3."releaseId" WHERE ci3."userId" = item."userId" AND r3."artistName" = release."artistName")`, 'investmentCurrency')
            .addSelect(`(SELECT MAX(r3."marketCurrency") FROM collection_items ci3 INNER JOIN releases r3 ON r3.id = ci3."releaseId" WHERE ci3."userId" = item."userId" AND r3."artistName" = release."artistName" AND COALESCE(r3."marketMedian", r3."marketValue") IS NOT NULL)`, 'marketCurrency')
            .addSelect('ARRAY_AGG(DISTINCT release.format) FILTER (WHERE release.format IS NOT NULL)', 'formats')
            .addSelect('ARRAY_AGG(DISTINCT release.country) FILTER (WHERE release.country IS NOT NULL)', 'countries')
            .addSelect(`COALESCE((SELECT jsonb_object_agg(fc.format, fc.cnt) FROM (SELECT r2.format, COUNT(ci2.id)::int AS cnt FROM collection_items ci2 INNER JOIN releases r2 ON r2.id = ci2."releaseId" WHERE ci2."userId" = item."userId" AND r2."artistName" = release."artistName" GROUP BY r2.format) fc), '{}'::jsonb)`, 'copiesByFormat')
            .where('item."userId" = :userId', { userId, unknown: 'Artista desconocido' })
            .groupBy('release."artistName"')
            .addGroupBy('item."userId"')
            .orderBy('"copiesCount"', 'DESC')
            .getRawMany();
        return rows.map((row: { name: string; imageUrl?: string; bannerUrl?: string; discogsId?: number | string; copiesCount: string; releasesCount: string; formatsCount: string; totalInvested?: string | number; discogsMarketValue?: string | number | null; investmentCurrency?: string | null; marketCurrency?: string | null; formats: string[]; countries: string[]; copiesByFormat?: Record<string, number> }) => ({ name: row.name, imageUrl: row.imageUrl ?? null, bannerUrl: row.bannerUrl ?? null, discogsId: row.discogsId ? Number(row.discogsId) : null, copiesCount: Number(row.copiesCount), releasesCount: Number(row.releasesCount), formatsCount: Number(row.formatsCount), totalInvested: Number(row.totalInvested ?? 0), discogsMarketValue: row.discogsMarketValue == null ? null : Number(row.discogsMarketValue), investmentCurrency: row.investmentCurrency || 'COP', marketCurrency: row.marketCurrency ?? null, formats: row.formats ?? [], countries: row.countries ?? [], copiesByFormat: row.copiesByFormat ?? {} }));
    }
    async artistFormats(userId: string, artist: string) { const rows = await this.repository.createQueryBuilder('item').innerJoin('item.release', 'release').select('release.format', 'name').addSelect('COUNT(item.id)', 'copiesCount').addSelect('COUNT(DISTINCT item."releaseId")', 'releasesCount').where('item."userId" = :userId', { userId }).andWhere('LOWER(release."artistName") = LOWER(:artist)', { artist: decodeURIComponent(artist) }).groupBy('release.format').orderBy('release.format', 'ASC').getRawMany(); return rows.map((row: { name: string; copiesCount: string; releasesCount: string }) => ({ name: row.name, copiesCount: Number(row.copiesCount), releasesCount: Number(row.releasesCount) })); }
    async artistFormatReleases(userId: string, artist: string, format: string) { const rows = await this.repository.createQueryBuilder('item').innerJoinAndSelect('item.release', 'release').where('item."userId" = :userId', { userId }).andWhere('LOWER(release."artistName") = LOWER(:artist)', { artist: decodeURIComponent(artist) }).andWhere(`${formatCategorySql('release.format')} = :format`, { format: formatCategory(format) }).orderBy('release.title', 'ASC').getMany(); const grouped = new Map<string, { release: CollectionItem['release']; copiesCount: number; itemIds: string[] }>(); rows.forEach((item) => { const key = item.release.id; const current = grouped.get(key) || { release: item.release, copiesCount: 0, itemIds: [] }; current.copiesCount++; current.itemIds.push(item.id); grouped.set(key, current); }); return [...grouped.values()]; }
    releaseCopies(userId: string, releaseId: string) { return this.repository.find({ where: { userId, releaseId }, relations: { release: true }, order: { createdAt: 'DESC' } }); }
    async findOne(id: string, userId?: string): Promise<CollectionItem> { const item = await this.repository.findOne({ where: { id }, relations: { release: true } }); if (!item) throw new NotFoundException(`Collection item ${id} not found`); if (userId && item.userId !== userId) throw new ForbiddenException('Collection item does not belong to the current user'); return item; }
    async update(id: string, dto: UpdateCollectionItemDto, userId?: string): Promise<CollectionItem> {
        const item = await this.findOne(id, userId);
        // A partial update may only edit this user's copy; preserve ownership and release identity.
        Object.assign(item, dto, { userId: item.userId, releaseId: item.releaseId });
        if (dto.purchasePrice !== undefined) item.purchasePrice = dto.purchasePrice.toFixed(2);
        if (dto.shippingCost !== undefined) item.shippingCost = dto.shippingCost.toFixed(2);
        if (dto.taxes !== undefined) item.taxes = dto.taxes.toFixed(2);
        if (dto.customsFees !== undefined) item.customsFees = dto.customsFees.toFixed(2);
        if (dto.additionalCosts !== undefined) item.additionalCosts = dto.additionalCosts.toFixed(2);
        if (dto.currentValue !== undefined) item.currentValue = dto.currentValue.toFixed(2);
        if (dto.purchaseCurrency) item.purchaseCurrency = dto.purchaseCurrency.toUpperCase();
        if (dto.valueCurrency) item.valueCurrency = dto.valueCurrency.toUpperCase();
        return this.repository.save(item);
    }
    async remove(id: string, userId?: string): Promise<void> {
        await this.findOne(id, userId);
        const result = await this.repository.delete(id);
        if (!result.affected) throw new NotFoundException(`Collection item ${id} not found`);
    }
}
