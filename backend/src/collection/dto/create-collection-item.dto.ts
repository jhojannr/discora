import { IsBoolean, IsDateString, IsEnum, IsNumber, IsOptional, IsString, IsUUID, Length, MaxLength } from 'class-validator';
import { CollectionItemStatus, ConditionGrade, SealedStatus } from '../entities/collection-item.entity';
export class CreateCollectionItemDto {
    @IsUUID() userId!: string;
    @IsUUID() releaseId!: string;
    @IsEnum(ConditionGrade) mediaCondition!: ConditionGrade;
    @IsEnum(ConditionGrade) sleeveCondition!: ConditionGrade;
    @IsOptional() @IsNumber() purchasePrice?: number;
    @IsOptional() @IsNumber() shippingCost?: number;
    @IsOptional() @IsNumber() taxes?: number;
    @IsOptional() @IsNumber() customsFees?: number;
    @IsOptional() @IsNumber() additionalCosts?: number;
    @IsOptional() @IsNumber() currentValue?: number;
    @IsOptional() @IsString() @Length(3, 3) purchaseCurrency?: string;
    @IsOptional() @IsString() @Length(3, 3) valueCurrency?: string;
    @IsOptional() @IsDateString() purchaseDate?: string;
    @IsOptional() @IsString() @MaxLength(255) purchaseLocation?: string;
    @IsOptional() @IsString() notes?: string;
    @IsOptional() @IsEnum(CollectionItemStatus) status?: CollectionItemStatus;
    @IsOptional() @IsEnum(SealedStatus) sealedStatus?: SealedStatus;
    @IsOptional() @IsBoolean() isFavorite?: boolean;
}
