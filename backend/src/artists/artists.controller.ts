import { Body, Controller, Get, Headers, Param, ParseIntPipe, Post } from '@nestjs/common';
import { CreateArtistDto } from './dto/create-artist.dto';
import { ArtistsService } from './artists.service';
import { requireSessionUser } from '../common/session';

@Controller('artists')
export class ArtistsController {
    constructor(private readonly artistsService: ArtistsService) {}

    @Post()
    create(@Body() dto: CreateArtistDto, @Headers('cookie') cookie?: string) {
        requireSessionUser(cookie);
        return this.artistsService.create(dto);
    }

    @Get()
    findAll() {
        return this.artistsService.findAll();
    }

    @Get('discogs/:discogsId')
    findByDiscogsId(@Param('discogsId', ParseIntPipe) discogsId: number) {
        return this.artistsService.findByDiscogsId(discogsId);
    }
}
