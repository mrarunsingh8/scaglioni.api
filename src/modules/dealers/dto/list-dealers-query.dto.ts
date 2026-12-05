import { IsIn, IsOptional, IsString, MaxLength } from "class-validator";
import type { DealerStatus } from "../entities/dealer.entity.js";

export class ListDealersQueryDto {
  @IsOptional()
  @IsIn(["pending", "approved", "rejected"])
  status?: DealerStatus;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  search?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;
}
