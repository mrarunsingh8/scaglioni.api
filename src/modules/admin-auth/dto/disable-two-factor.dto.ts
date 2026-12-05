import { IsString, Matches, MaxLength, MinLength } from "class-validator";

export class DisableTwoFactorDto {
  @IsString()
  @MinLength(8)
  @MaxLength(72)
  password: string;

  @IsString()
  @Matches(/^\d{6}$/)
  code: string;
}
