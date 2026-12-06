import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { GenderEnum } from '../../../common/enums/GenderEnum.js';
import {
  ProductVisibilityEnum,
  PublicationStatusEnum,
} from '../enums/product.enums.js';

export class ListProductsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit: number = 25;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  search?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  groupId?: number;

  @IsOptional()
  @IsEnum(GenderEnum)
  gender?: GenderEnum;

  @IsOptional()
  @IsEnum(ProductVisibilityEnum)
  visibility?: ProductVisibilityEnum;

  @IsOptional()
  @IsEnum(PublicationStatusEnum)
  publicationStatus?: PublicationStatusEnum;
}
