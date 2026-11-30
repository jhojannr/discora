import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CreateExternalAccountDto } from './dto/create-external-account.dto';
import { ExternalAccount } from './entities/external-account.entity';

@Injectable()
export class ExternalAccountsService {
    constructor(
        @InjectRepository(ExternalAccount)
        private readonly externalAccountsRepository: Repository<ExternalAccount>,
    ) {}

    async create(dto: CreateExternalAccountDto): Promise<ExternalAccount> {
        const account = this.externalAccountsRepository.create({
            userId: dto.userId,
            provider: dto.provider,
            providerUserId: dto.providerUserId,
            username: dto.username ?? null,
            accessToken: dto.accessToken ?? null,
            refreshToken: dto.refreshToken ?? null,
            expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
        });

        return this.externalAccountsRepository.save(account);
    }

    findByUser(userId: string): Promise<ExternalAccount[]> {
        return this.externalAccountsRepository.find({
            where: { userId },
            order: { createdAt: 'DESC' },
        });
    }

    async findOne(id: string): Promise<ExternalAccount> {
        const account = await this.externalAccountsRepository.findOne({ where: { id } });
        if (!account) {
            throw new NotFoundException(`External account ${id} not found`);
        }

        return account;
    }

    async findOneForUser(id: string, userId: string): Promise<ExternalAccount> {
        const account = await this.findOne(id);
        if (account.userId !== userId) {
            throw new NotFoundException(`External account ${id} not found`);
        }
        return account;
    }
}
