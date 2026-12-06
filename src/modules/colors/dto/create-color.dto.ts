import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { StatusEnum } from "../../../common/enums/StatusEnum.js";

export class CreateColorDto {
    @ApiProperty({ example: 'Red' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({ example: '#FF0000' })
    @IsString()
    @IsNotEmpty()
    hexCode: string;

    @IsOptional()
    @ApiProperty({ enum: StatusEnum, example: StatusEnum.ACTIVE })
    @IsEnum(StatusEnum, {
        message: `Status must be one of: ${Object.values(StatusEnum).join(', ')}`,
    })
    status: StatusEnum;
}
