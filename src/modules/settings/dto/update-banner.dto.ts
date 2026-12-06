import { IsBoolean, IsInt, IsOptional, Min } from "class-validator";

export class UpdateBannerDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
