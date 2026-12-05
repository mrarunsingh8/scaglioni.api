import { IsString, Matches } from "class-validator";

export class EnableTwoFactorDto {
  @IsString()
  @Matches(/^\d{6}$/)
  code: string;
}
