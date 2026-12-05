import { IsNotEmpty, IsString, MaxLength } from "class-validator";

export class CreateGroupDto {
    @IsString()
    @IsNotEmpty()
    @MaxLength(150)
    title: string;
}
