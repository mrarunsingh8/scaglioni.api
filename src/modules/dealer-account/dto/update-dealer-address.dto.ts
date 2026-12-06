import { PartialType } from "@nestjs/mapped-types";
import { CreateDealerAddressDto } from "./create-dealer-address.dto.js";

export class UpdateDealerAddressDto extends PartialType(
  CreateDealerAddressDto,
) {}
