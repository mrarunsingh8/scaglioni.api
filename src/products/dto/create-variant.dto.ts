import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { StatusEnum } from '../../common/enums/StatusEnum.js';

export class CreateVariantDto {
  @ApiProperty({
    type: [Number],
    example: [3, 12],
    description: 'One value per variant attribute, e.g. [Brown, 42]',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsInt({ each: true })
  attributeValueIds: number[];

  @ApiPropertyOptional({
    example: 'AW-BOOT-03-MEN-BROWN-42',
    description: 'Auto-generated if omitted',
  })
  @IsOptional()
  @IsString()
  @MaxLength(150)
  sku?: string;

  @ApiPropertyOptional({ example: 10, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number;

  @ApiPropertyOptional({
    example: 92.0,
    description: 'Overrides the product wholesale price',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  wholesalePrice?: number;

  @ApiPropertyOptional({ enum: StatusEnum, default: StatusEnum.ACTIVE })
  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum;
}
