import { Controller, Get, Headers, Param, ParseIntPipe, Post, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { ConfigService } from '@nestjs/config';
import { DiscogsService } from './discogs.service';
import { createSession, requireSessionUser } from '../common/session';

@Controller('discogs')
export class DiscogsController {
    constructor(private readonly service: DiscogsService, private readonly config: ConfigService) {}

    @Get('oauth/start')
    startOAuth() { return this.service.beginOAuth(); }

    @Get('me')
    currentAccount(@Headers('cookie') cookie?: string) {
        return this.service.currentAccount(requireSessionUser(cookie));
    }

    @Post('logout')
    logout(@Res({ passthrough: true }) response: Response) {
        const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:9000');
        response.clearCookie('discora_session', {
            httpOnly: true,
            sameSite: 'lax',
            secure: new URL(frontendUrl).protocol === 'https:',
            path: '/',
        });
        return { success: true };
    }

    @Get('oauth/callback')
    async callback(@Query('oauth_token') token: string, @Query('oauth_verifier') verifier: string, @Res() response: Response) {
        const frontendUrl = this.config.get<string>('FRONTEND_URL', 'http://localhost:9000');
        try {
            const user = await this.service.completeOAuth(token, verifier);
            response.cookie('discora_session', createSession(user.id), {
                httpOnly: true,
                sameSite: 'lax',
                secure: new URL(frontendUrl).protocol === 'https:',
                path: '/',
                maxAge: 1000 * 60 * 60 * 24 * 30,
            });
            return response.redirect(`${frontendUrl}/#/oauth/callback?connected=1`);
        } catch (error) {
            const message = error instanceof Error ? error.message : 'No se pudo completar la conexión con Discogs';
            return response.redirect(`${frontendUrl}/#/oauth/callback?error=${encodeURIComponent(message)}`);
        }
    }

    @Post('me/import')
    importMyCollection(@Headers('cookie') cookie?: string) {
        return this.service.importCollection(requireSessionUser(cookie));
    }
    @Post('me/sync-details')
    syncCollectionDetails(@Headers('cookie') cookie?: string) {
        return this.service.syncCollectionDetails(requireSessionUser(cookie));
    }
    @Get('me/value')
    collectionValue(@Headers('cookie') cookie?: string) {
        return this.service.collectionValue(requireSessionUser(cookie));
    }
    @Get('me/value/history')
    collectionValueHistory(@Headers('cookie') cookie?: string) {
        return this.service.collectionValueHistory(requireSessionUser(cookie));
    }
    @Get('me/artists/:artistId/image')
    artistImage(@Param('artistId', ParseIntPipe) artistId: number, @Headers('cookie') cookie?: string) {
        return this.service.artistImage(requireSessionUser(cookie), artistId);
    }
    @Post('me/sync/release/:releaseId')
    syncRelease(@Param('releaseId') releaseId: string, @Headers('cookie') cookie?: string) {
        return this.service.syncReleaseCollection(requireSessionUser(cookie), Number(releaseId));
    }
}
