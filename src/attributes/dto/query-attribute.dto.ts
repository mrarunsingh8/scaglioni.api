import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsEnum, IsOptional } from 'class-validator';
import { StatusEnum } from '../../common/enums/StatusEnum.js';

const toBool = ({ value }: { value: unknown }) =>
  value === 'true' ? true : value === 'false' ? false : value;

export class QueryAttributeDto {
  @ApiPropertyOptional({
    description: 'Include each attribute’s values (for filter menus / forms)',
  })
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  withValues?: boolean;

  @ApiPropertyOptional({
    description: 'Only variant (stock) attributes, or only non-variant ones',
  })
  @IsOptional()
  @Transform(toBool)
  @IsBoolean()
  isVariant?: boolean;

  @ApiPropertyOptional({ enum: StatusEnum })
  @IsOptional()
  @IsEnum(StatusEnum)
  status?: StatusEnum;
}
