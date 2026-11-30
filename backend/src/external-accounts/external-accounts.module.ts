import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExternalAccount } from './entities/external-account.entity';
import { ExternalAccountsController } from './external-accounts.controller';
import { ExternalAccountsService } from './external-accounts.service';

@Module({
    imports: [TypeOrmModule.forFeature([ExternalAccount])],
    controllers: [ExternalAccountsController],
    providers: [ExternalAccountsService],
    exports: [ExternalAccountsService],
})
export class ExternalAccountsModule {}
