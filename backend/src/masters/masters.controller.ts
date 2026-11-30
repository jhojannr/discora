import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { CreateMasterDto } from './dto/create-master.dto';
import { MastersService } from './masters.service';
import { requireSessionUser } from '../common/session';
@Controller('masters')
export class MastersController {
    constructor(private readonly service: MastersService) {}
    @Post() create(@Body() dto: CreateMasterDto, @Headers('cookie') cookie?: string) { requireSessionUser(cookie); return this.service.create(dto); }
    @Get() findAll() { return this.service.findAll(); }
    @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
}
