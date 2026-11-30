import {
    IsDateString,
    IsEnum,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
} from 'class-validator';
import { ExternalAccountProvider } from '../entities/external-account.entity';

export class CreateExternalAccountDto {
    @IsUUID()
    userId!: string;

    @IsEnum(ExternalAccountProvider)
    provider!: ExternalAccountProvider;

    @IsString()
    @MaxLength(255)
    providerUserId!: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    username?: string;

    @IsOptional()
    @IsString()
    accessToken?: string;

    @IsOptional()
    @IsString()
    refreshToken?: string;

    @IsOptional()
    @IsDateString()
    expiresAt?: string;
}
