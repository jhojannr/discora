import { Body, Controller, Get, Headers, Param, Post } from '@nestjs/common';
import { CreateExternalAccountDto } from './dto/create-external-account.dto';
import { ExternalAccountsService } from './external-accounts.service';
import { requireSessionUser } from '../common/session';

@Controller('external-accounts')
export class ExternalAccountsController {
    constructor(private readonly externalAccountsService: ExternalAccountsService) {}

    @Post()
    create(@Body() dto: CreateExternalAccountDto, @Headers('cookie') cookie?: string) {
        const userId = requireSessionUser(cookie);
        return this.externalAccountsService.create({ ...dto, userId });
    }

    @Get('user/:userId')
    findByUser(@Param('userId') userId: string, @Headers('cookie') cookie?: string) {
        if (requireSessionUser(cookie) !== userId) return [];
        return this.externalAccountsService.findByUser(userId);
    }

    @Get(':id')
    findOne(@Param('id') id: string, @Headers('cookie') cookie?: string) {
        return this.externalAccountsService.findOneForUser(id, requireSessionUser(cookie));
    }
}
