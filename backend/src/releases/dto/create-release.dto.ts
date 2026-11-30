import { IsInt, IsOptional, IsString, IsUrl, IsUUID, MaxLength } from 'class-validator';
export class CreateReleaseDto {
    @IsInt() discogsId!: number;
    @IsString() @MaxLength(255) title!: string;
    @IsOptional() @IsString() @MaxLength(120) country?: string;
    @IsOptional() @IsInt() year?: number;
    @IsString() @MaxLength(120) format!: string;
    @IsOptional() @IsString() @MaxLength(255) label?: string;
    @IsOptional() @IsString() @MaxLength(255) catalogNumber?: string;
    @IsOptional() @IsUrl() @MaxLength(500) uri?: string;
    @IsOptional() @IsUUID() masterId?: string;
}
