import { ApiProperty } from "@nestjs/swagger";
import { IsEnum, IsNotEmpty, IsOptional, IsString } from "class-validator";
import { StatusEnum } from "../../../common/enums/StatusEnum.js";

export class CreateSizeDto {
    @ApiProperty({ example: 'UA' })
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsOptional()
    @ApiProperty({ enum: StatusEnum, example: StatusEnum.ACTIVE })
    @IsEnum(StatusEnum, {
        message: `Status must be one of: ${Object.values(StatusEnum).join(', ')}`,
    })
    status: StatusEnum;
}
