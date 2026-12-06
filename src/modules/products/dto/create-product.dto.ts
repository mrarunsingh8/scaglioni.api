import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { GenderEnum } from '../../../common/enums/GenderEnum.js';
import {
  ProductVisibilityEnum,
  PublicationStatusEnum,
} from '../enums/product.enums.js';

export class ProductSpecificationDto {
  @ApiProperty({ example: 'Sole' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  label: string;

  @ApiProperty({ example: 'Leather' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  value: string;
}

export class CreateProductDto {
  @ApiProperty({ example: 'SC-1024' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  articleCode: string;

  @ApiProperty({ example: 'Milano Oxford' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name: string;

  @ApiPropertyOptional({ example: 'Hand-stitched calfskin oxford.' })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  @IsPositive()
  groupId: number;

  @ApiProperty({ enum: GenderEnum, example: GenderEnum.MEN })
  @IsEnum(GenderEnum, {
    message: `Gender must be one of: ${Object.values(GenderEnum).join(', ')}`,
  })
  gender: GenderEnum;

  @ApiPropertyOptional({ type: [Number], example: [1] })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsInt({ each: true })
  @IsPositive({ each: true })
  materialIds?: number[];

  @ApiPropertyOptional({ type: [ProductSpecificationDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductSpecificationDto)
  specifications?: ProductSpecificationDto[];

  @ApiPropertyOptional({ enum: ProductVisibilityEnum })
  @IsOptional()
  @IsEnum(ProductVisibilityEnum, {
    message: `Visibility must be one of: ${Object.values(ProductVisibilityEnum).join(', ')}`,
  })
  visibility?: ProductVisibilityEnum;

  @ApiPropertyOptional({ enum: PublicationStatusEnum })
  @IsOptional()
  @IsEnum(PublicationStatusEnum, {
    message: `Publication status must be one of: ${Object.values(PublicationStatusEnum).join(', ')}`,
  })
  publicationStatus?: PublicationStatusEnum;
}
