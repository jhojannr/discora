import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Query, UnauthorizedException } from '@nestjs/common';
import { requireSessionUser } from '../common/session';
import { CreateCollectionItemDto } from './dto/create-collection-item.dto';
import { UpdateCollectionItemDto } from './dto/update-collection-item.dto';
import { CollectionService } from './collection.service';
@Controller('collection-items')
export class CollectionController {
    constructor(private readonly service: CollectionService) {}
    @Post() create(@Body() dto: CreateCollectionItemDto, @Headers('cookie') cookie?: string) { return this.service.create({ ...dto, userId: this.requireUser(cookie) }); }
    @Get('me/artists') myArtists(@Headers('cookie') cookie?: string) { return this.service.artists(this.requireUser(cookie)); }
    @Get('me/summary') mySummary(@Headers('cookie') cookie?: string) { return this.service.summary(this.requireUser(cookie)); }
    @Get('me/artists/:artist/formats') myArtistFormats(@Param('artist') artist: string, @Headers('cookie') cookie?: string) { return this.service.artistFormats(this.requireUser(cookie), artist); }
    @Get('me/artists/:artist/formats/:format/releases') myArtistFormatReleases(@Param('artist') artist: string, @Param('format') format: string, @Headers('cookie') cookie?: string) { return this.service.artistFormatReleases(this.requireUser(cookie), artist, format); }
    @Get('me/releases/:releaseId/copies') myReleaseCopies(@Param('releaseId') releaseId: string, @Headers('cookie') cookie?: string) { return this.service.releaseCopies(this.requireUser(cookie), releaseId); }
    @Get('user/:userId') findByUser(@Param('userId') userId: string, @Headers('cookie') cookie?: string, @Query('page') page?: string, @Query('limit') limit?: string, @Query('format') format?: string, @Query('country') country?: string, @Query('condition') condition?: string, @Query('status') status?: string, @Query('location') location?: string, @Query('search') search?: string, @Query('sort') sort?: string, @Query('sealed') sealed?: string, @Query('favorite') favorite?: string, @Query('minPrice') minPrice?: string, @Query('maxPrice') maxPrice?: string, @Query('minValue') minValue?: string, @Query('maxValue') maxValue?: string, @Query('year') year?: string, @Query('decade') decade?: string, @Query('label') label?: string, @Query('purchaseDateFrom') purchaseDateFrom?: string, @Query('purchaseDateTo') purchaseDateTo?: string, @Query('artist') artist?: string) { return this.service.findByUser(this.requireOwner(userId, cookie), { page: Number(page) || 1, limit: Number(limit) || 50, format, country, condition, status, location, search, sort, sealed, favorite, artist, year: year ? Number(year) : undefined, decade: decade ? Number(decade) : undefined, label, purchaseDateFrom, purchaseDateTo, minPrice: minPrice ? Number(minPrice) : undefined, maxPrice: maxPrice ? Number(maxPrice) : undefined, minValue: minValue ? Number(minValue) : undefined, maxValue: maxValue ? Number(maxValue) : undefined }); }
    @Get('user/:userId/summary') summary(@Param('userId') userId: string, @Headers('cookie') cookie?: string) { return this.service.summary(this.requireOwner(userId, cookie)); }
    @Get('user/:userId/artists') artists(@Param('userId') userId: string, @Headers('cookie') cookie?: string) { return this.service.artists(this.requireOwner(userId, cookie)); }
    @Get('user/:userId/artists/:artist/formats') artistFormats(@Param('userId') userId: string, @Param('artist') artist: string, @Headers('cookie') cookie?: string) { return this.service.artistFormats(this.requireOwner(userId, cookie), artist); }
    @Get('user/:userId/artists/:artist/formats/:format/releases') artistFormatReleases(@Param('userId') userId: string, @Param('artist') artist: string, @Param('format') format: string, @Headers('cookie') cookie?: string) { return this.service.artistFormatReleases(this.requireOwner(userId, cookie), artist, format); }
    @Get('user/:userId/releases/:releaseId/copies') releaseCopies(@Param('userId') userId: string, @Param('releaseId') releaseId: string, @Headers('cookie') cookie?: string) { return this.service.releaseCopies(this.requireOwner(userId, cookie), releaseId); }
    @Get(':id') findOne(@Param('id') id: string, @Headers('cookie') cookie?: string) { return this.service.findOne(id, this.requireUser(cookie)); }
    @Patch(':id') update(@Param('id') id: string, @Body() dto: UpdateCollectionItemDto, @Headers('cookie') cookie?: string) { return this.service.update(id, dto, this.requireUser(cookie)); }
    @Delete(':id') remove(@Param('id') id: string, @Headers('cookie') cookie?: string) { return this.service.remove(id, this.requireUser(cookie)); }
    private requireUser(cookie?: string): string { return requireSessionUser(cookie); }
    private requireOwner(userId: string, cookie?: string): string { const sessionUserId = this.requireUser(cookie); if (sessionUserId !== userId) throw new UnauthorizedException('La colección no pertenece a la sesión actual'); return sessionUserId; }
}
