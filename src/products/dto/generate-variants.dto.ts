import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  Min,
} from 'class-validator';

export class GenerateVariantsDto {
  @ApiProperty({
    type: [Number],
    example: [3, 4, 10, 11, 12],
    description:
      'Values from one or more variant attributes. Every combination is created (e.g. 2 colours × 3 sizes = 6 variants); existing ones are skipped.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsInt({ each: true })
  attributeValueIds: number[];

  @ApiPropertyOptional({
    example: 0,
    default: 0,
    description: 'Initial stock for each new variant',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  stock?: number;
}
