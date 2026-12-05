import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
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
  SeasonEnum,
} from '../enums/product.enums.js';

export class CreateProductDto {
  @ApiProperty({ example: '03' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  articleNum: string;

  @ApiProperty({ example: 'Boot' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(300)
  title: string;

  @ApiPropertyOptional({
    example:
      "Men's autumn/winter wholesale boot in brown, cut from oily nubuck on the Boot sole.",
  })
  @IsOptional()
  @IsString()
  @MaxLength(3000)
  description?: string;

  @ApiPropertyOptional({
    example: 'aw-boot-03-men',
    description:
      'Auto-generated from season, title, article number and gender if omitted',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase letters, numbers and hyphens',
  })
  slug?: string;

  @ApiProperty({
    example: 'Boot',
    description: 'Boot, Shoe, Ankle boot, Sandal, Sneaker…',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  type: string;

  @ApiProperty({ enum: GenderEnum, example: GenderEnum.MEN })
  @IsEnum(GenderEnum)
  gender: GenderEnum;

  @ApiProperty({ enum: SeasonEnum, example: SeasonEnum.AW })
  @IsEnum(SeasonEnum)
  season: SeasonEnum;

  @ApiProperty({ example: 2026 })
  @Type(() => Number)
  @IsInt()
  @Min(2000)
  @Max(2100)
  year: number;

  @ApiPropertyOptional({ example: 'Nubuck Oily' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  upperMaterial?: string;

  @ApiPropertyOptional({ example: 'Leather' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  liningMaterial?: string;

  @ApiPropertyOptional({ example: 'Rubber' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  soleMaterial?: string;

  @ApiPropertyOptional({
    type: [Number],
    example: [39, 40, 41, 42, 43, 44, 45, 46],
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(30, { each: true })
  @Max(50, { each: true })
  sizes?: number[];

  @ApiPropertyOptional({
    type: [String],
    example: ['https://cdn.example.com/boot-03-brown-1.jpg'],
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional({ example: 89.5, description: 'Wholesale price in EUR' })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  wholesalePrice?: number;

  @ApiPropertyOptional({
    enum: AvailabilityEnum,
    default: AvailabilityEnum.IN_STOCK,
  })
  @IsOptional()
  @IsEnum(AvailabilityEnum)
  availability?: AvailabilityEnum;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsOptional()
  @IsBoolean()
  isNewArrival?: boolean;

  @ApiPropertyOptional({ enum: StatusEnum, default: StatusEnum.ACTIVE })
  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum;

  @ApiPropertyOptional({ example: 1, description: 'Sole group id' })
  @IsOptional()
  @IsInt()
  @IsPositive()
  groupId?: number;

  @ApiPropertyOptional({
    type: [Number],
    example: [5, 9],
    description:
      'Descriptive (non-stock) attribute value ids, e.g. Material: Leather. Colours/sizes go into variants.',
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  attributeValueIds?: number[];
}
