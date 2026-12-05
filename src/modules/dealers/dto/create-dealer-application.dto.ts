import { Transform } from "class-transformer";
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateDealerApplicationDto {
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  companyName: string;

  @IsString()
  @MinLength(5)
  @MaxLength(40)
  @Matches(/^[A-Za-z0-9.\- ]+$/)
  vatNumber: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  contactPerson: string;

  @Transform(({ value }) =>
    typeof value === "string" ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(160)
  email: string;

  @IsString()
  @MinLength(5)
  @MaxLength(40)
  @Matches(/^[0-9+()\-.\s]+$/)
  telephone: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  country: string;

  @IsString()
  @MinLength(5)
  @MaxLength(500)
  billingAddress: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  shopDescription?: string;
}
