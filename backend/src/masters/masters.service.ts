import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateMasterDto } from './dto/create-master.dto';
import { Master } from './entities/master.entity';
@Injectable()
export class MastersService {
    constructor(@InjectRepository(Master) private readonly repository: Repository<Master>) {}
    async create(dto: CreateMasterDto): Promise<Master> {
        if (await this.repository.findOne({ where: { discogsId: dto.discogsId } })) {
            throw new ConflictException(`Master with Discogs ID ${dto.discogsId} already exists`);
        }
        return this.repository.save(this.repository.create({ ...dto, year: dto.year ?? null, uri: dto.uri ?? null, artistId: dto.artistId ?? null }));
    }
    findAll(): Promise<Master[]> { return this.repository.find({ relations: { artist: true }, order: { title: 'ASC' } }); }
    findOne(id: string): Promise<Master | null> { return this.repository.findOne({ where: { id }, relations: { artist: true } }); }
}
