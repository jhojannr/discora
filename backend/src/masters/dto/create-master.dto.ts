import { IsInt, IsOptional, IsString, IsUrl, IsUUID, MaxLength } from 'class-validator';
export class CreateMasterDto {
    @IsInt() discogsId!: number;
    @IsString() @MaxLength(255) title!: string;
    @IsOptional() @IsInt() year?: number;
    @IsOptional() @IsUrl() @MaxLength(500) uri?: string;
    @IsOptional() @IsUUID() artistId?: string;
}
