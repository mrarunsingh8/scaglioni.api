import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { StatusEnum } from '../../common/enums/StatusEnum.js';

export class CreateAttributeValueDto {
  @ApiProperty({ example: 'Brown' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  value: string;

  @ApiPropertyOptional({
    example: '#6B4226',
    description: 'Swatch colour (color attributes)',
  })
  @IsOptional()
  @Matches(/^#[0-9A-Fa-f]{6}$/, { message: 'hexCode must look like #RRGGBB' })
  hexCode?: string;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiPropertyOptional({ enum: StatusEnum, default: StatusEnum.ACTIVE })
  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum;
}
