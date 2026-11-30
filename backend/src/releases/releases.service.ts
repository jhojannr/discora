import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateReleaseDto } from './dto/create-release.dto';
import { Release } from './entities/release.entity';
@Injectable()
export class ReleasesService {
    constructor(@InjectRepository(Release) private readonly repository: Repository<Release>) {}
    async create(dto: CreateReleaseDto): Promise<Release> {
        if (await this.repository.findOne({ where: { discogsId: dto.discogsId } })) throw new ConflictException(`Release with Discogs ID ${dto.discogsId} already exists`);
        return this.repository.save(this.repository.create({ ...dto, country: dto.country ?? null, year: dto.year ?? null, label: dto.label ?? null, catalogNumber: dto.catalogNumber ?? null, uri: dto.uri ?? null, masterId: dto.masterId ?? null }));
    }
    findAll(): Promise<Release[]> { return this.repository.find({ relations: { master: true }, order: { title: 'ASC' } }); }
    findOne(id: string): Promise<Release | null> { return this.repository.findOne({ where: { id }, relations: { master: true } }); }
}
