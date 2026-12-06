import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';

export class AddProductColorDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  @IsPositive()
  colorId: number;
}
