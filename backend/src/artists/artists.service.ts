import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateArtistDto } from './dto/create-artist.dto';
import { Artist } from './entities/artist.entity';

@Injectable()
export class ArtistsService {
    constructor(
        @InjectRepository(Artist)
        private readonly artistsRepository: Repository<Artist>,
    ) {}

    async create(dto: CreateArtistDto): Promise<Artist> {
        const existing = await this.artistsRepository.findOne({
            where: { discogsId: dto.discogsId },
        });
        if (existing) {
            throw new ConflictException(`Artist with Discogs ID ${dto.discogsId} already exists`);
        }

        const artist = this.artistsRepository.create({
            discogsId: dto.discogsId,
            name: dto.name,
            realName: dto.realName ?? null,
            profile: dto.profile ?? null,
            uri: dto.uri ?? null,
            imageUrl: dto.imageUrl ?? null,
        });

        return this.artistsRepository.save(artist);
    }

    findAll(): Promise<Artist[]> {
        return this.artistsRepository.find({ order: { name: 'ASC' } });
    }

    findByDiscogsId(discogsId: number): Promise<Artist | null> {
        return this.artistsRepository.findOne({ where: { discogsId } });
    }
}
