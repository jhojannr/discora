import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Artist } from '../artists/entities/artist.entity';
import { CollectionItem } from '../collection/entities/collection-item.entity';
import { ExternalAccount } from '../external-accounts/entities/external-account.entity';
import { Master } from '../masters/entities/master.entity';
import { Release } from '../releases/entities/release.entity';
import { User } from '../users/entities/user.entity';
import { DiscogsController } from './discogs.controller';
import { DiscogsService } from './discogs.service';
import { DiscogsCollectionValuation } from './entities/discogs-collection-valuation.entity';

@Module({
    imports: [TypeOrmModule.forFeature([ExternalAccount, User, Artist, Master, Release, CollectionItem, DiscogsCollectionValuation])],
    controllers: [DiscogsController],
    providers: [DiscogsService],
    exports: [DiscogsService],
})
export class DiscogsModule {}
