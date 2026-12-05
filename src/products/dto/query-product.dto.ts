import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { StatusEnum } from '../../common/enums/StatusEnum.js';
import {
  AvailabilityEnum,
  GenderEnum,
  ProductSortEnum,
  SeasonEnum,
} from '../enums/product.enums.js';

const toBool = ({ value }: { value: unknown }) =>
  value === true || value === 'true'
    ? true
    : value === false || value === 'false'
      ? false
      : value;

export class QueryProductDto {
  @ApiPropertyOptional({
    description: 'Search title, article number, description',
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  @ApiPropertyOptional({ enum: GenderEnum })
  @IsOptional()
  @IsEnum(GenderEnum)
  gender?: GenderEnum;

  @ApiPropertyOptional({ enum: SeasonEnum })
  @IsOptional()
  @IsEnum(SeasonEnum)
  season?: SeasonEnum;

  @ApiPropertyOptional({ example: 2026 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  year?: number;

  @ApiPropertyOptional({ example: 'Boot' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  type?: string;

  @ApiPropertyOptional({
    example: 'color:Black,size:42',
    description:
      'Filter by attribute slug and value name. Comma-separated, all must match.',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(/^[a-z0-9-]+:[^,:]+(,[a-z0-9-]+:[^,:]+)*$/, {
    message: 'attributes must look like "color:Black,size:42"',
  })
  attributes?: string;

  @ApiPropertyOptional({
    type: [Number],
    description: 'Products having ALL of these attribute value ids, e.g. 3,12',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    (Array.isArray(value) ? value : String(value).split(',')).map(Number),
  )
  @IsInt({ each: true })
  attributeValueIds?: number[];

  @ApiPropertyOptional({
    description:
      'Only products with stock > 0 (with attribute filters: the matching variant must be in stock)',
  })
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  inStock?: boolean;

  @ApiPropertyOptional({ enum: AvailabilityEnum })
  @IsOptional()
  @IsEnum(AvailabilityEnum)
  availability?: AvailabilityEnum;

  @ApiPropertyOptional({ description: 'Sole group id' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  groupId?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  isNewArrival?: boolean;

  @ApiPropertyOptional({ enum: StatusEnum })
  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum;

  @ApiPropertyOptional({
    enum: ProductSortEnum,
    default: ProductSortEnum.FEATURED,
  })
  @IsOptional()
  @IsEnum(ProductSortEnum)
  sort?: ProductSortEnum = ProductSortEnum.FEATURED;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 24, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 24;
}
