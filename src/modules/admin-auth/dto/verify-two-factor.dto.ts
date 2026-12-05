import { IsNotEmpty, IsString, Matches } from "class-validator";

export class VerifyTwoFactorDto {
  @IsString()
  @IsNotEmpty()
  challengeToken: string;

  @IsString()
  @Matches(/^\d{6}$/)
  code: string;
}
