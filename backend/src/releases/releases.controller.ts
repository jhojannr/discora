import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { CreateReleaseDto } from './dto/create-release.dto';
import { ReleasesService } from './releases.service';
import { requireSessionUser } from '../common/session';
@Controller('releases')
export class ReleasesController {
    constructor(private readonly service: ReleasesService) {}
    @Post() create(@Body() dto: CreateReleaseDto, @Headers('cookie') cookie?: string) { requireSessionUser(cookie); return this.service.create(dto); }
    @Get() findAll() { return this.service.findAll(); }
    @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
}
