import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateGroupDto {
  @ApiProperty({ example: 'Shoes' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  title: string;
}
