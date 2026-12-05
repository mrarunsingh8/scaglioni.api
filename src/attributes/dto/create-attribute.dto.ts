import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { StatusEnum } from '../../common/enums/StatusEnum.js';
import {
  AttributeDeletePolicyEnum,
  AttributeDisplayTypeEnum,
} from '../enums/attribute.enums.js';

export class CreateAttributeDto {
  @ApiProperty({ example: 'Color' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({
    example: 'color',
    description: 'Auto-generated from name if omitted',
  })
  @IsOptional()
  @MaxLength(100)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, {
    message: 'slug must be lowercase letters, numbers and hyphens',
  })
  slug?: string;

  @ApiPropertyOptional({
    enum: AttributeDisplayTypeEnum,
    default: AttributeDisplayTypeEnum.TEXT,
  })
  @IsOptional()
  @IsEnum(AttributeDisplayTypeEnum)
  displayType?: AttributeDisplayTypeEnum;

  @ApiPropertyOptional({
    default: false,
    description:
      'Does this attribute affect stock? true → its values build product variants with their own stock (e.g. Color, Size).',
  })
  @IsOptional()
  @IsBoolean()
  isVariant?: boolean;

  @ApiPropertyOptional({
    enum: AttributeDeletePolicyEnum,
    default: AttributeDeletePolicyEnum.RESTRICT,
    description:
      'restrict = values in use cannot be deleted (strict). detach = deleting removes them from products (flexible). Variant attributes must be restrict.',
  })
  @IsOptional()
  @IsEnum(AttributeDeletePolicyEnum)
  deletePolicy?: AttributeDeletePolicyEnum;

  @ApiPropertyOptional({ example: 0 })
  @IsOptional()
  @IsInt()
  sortOrder?: number;

  @ApiPropertyOptional({ enum: StatusEnum, default: StatusEnum.ACTIVE })
  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum;
}
