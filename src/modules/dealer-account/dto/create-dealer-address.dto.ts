import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";

export class CreateDealerAddressDto {
  @IsOptional()
  @IsString()
  @MaxLength(60)
  label?: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  contactName: string;

  @IsString()
  @MinLength(2)
  @MaxLength(255)
  street: string;

  @IsString()
  @MinLength(1)
  @MaxLength(120)
  city: string;

  @IsString()
  @MinLength(1)
  @MaxLength(20)
  postalCode: string;

  @IsString()
  @MinLength(1)
  @MaxLength(80)
  country: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
