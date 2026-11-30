import { IsInt, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class CreateArtistDto {
    @IsInt()
    discogsId!: number;

    @IsString()
    @MaxLength(255)
    name!: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    realName?: string;

    @IsOptional()
    @IsString()
    profile?: string;

    @IsOptional()
    @IsUrl()
    @MaxLength(500)
    uri?: string;

    @IsOptional()
    @IsUrl()
    @MaxLength(500)
    imageUrl?: string;
}
