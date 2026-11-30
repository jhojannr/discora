import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Master } from './entities/master.entity';
import { MastersController } from './masters.controller';
import { MastersService } from './masters.service';
@Module({ imports: [TypeOrmModule.forFeature([Master])], controllers: [MastersController], providers: [MastersService], exports: [MastersService] })
export class MastersModule {}
