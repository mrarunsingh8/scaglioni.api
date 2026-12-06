import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  ValidateIf,
} from "class-validator";

export class UpdateWebsiteSettingsDto {
  @IsOptional()
  @IsString()
  @MaxLength(160)
  brandName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  legalName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  vatNumber?: string;

  @IsOptional()
  @ValidateIf((values: UpdateWebsiteSettingsDto) => values.contactEmail !== "")
  @IsEmail()
  @MaxLength(160)
  contactEmail?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  contactPhone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  contactAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  announcement?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  heroEyebrow?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  heroTitle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  heroDescription?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  heroPrimaryLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  heroPrimaryUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  heroWomenLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  heroWomenUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  heroMenLabel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  heroMenUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  featuredCollection?: string;

  @IsOptional()
  @IsString()
  @MaxLength(5000)
  about?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  footerText?: string;
}
