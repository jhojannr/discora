import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CollectionController } from './collection.controller';
import { CollectionService } from './collection.service';
import { CollectionItem } from './entities/collection-item.entity';
@Module({ imports: [TypeOrmModule.forFeature([CollectionItem])], controllers: [CollectionController], providers: [CollectionService], exports: [CollectionService] })
export class CollectionModule {}
