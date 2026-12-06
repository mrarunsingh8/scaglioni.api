import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentDealer } from "../../common/decorators/current-dealer.decorator.js";
import { DealerJwtGuard } from "../../common/guards/dealer-jwt.guard.js";
import type { DealerJwtPayload } from "../../common/interfaces/authenticated-request.interface.js";
import { DealerAccountService } from "./dealer-account.service.js";
import { CreateDealerAddressDto } from "./dto/create-dealer-address.dto.js";
import { UpdateDealerAddressDto } from "./dto/update-dealer-address.dto.js";
import { UpdateDealerProfileDto } from "./dto/update-dealer-profile.dto.js";
import type { DealerAddress } from "./entities/dealer-address.entity.js";
import type { DealerProfile } from "../dealers/dealer-profile.mapper.js";

@Controller("dealer")
@UseGuards(DealerJwtGuard)
export class DealerAccountController {
  constructor(private readonly dealerAccountService: DealerAccountService) {}

  @Get("profile")
  getProfile(@CurrentDealer() dealer: DealerJwtPayload): Promise<DealerProfile> {
    return this.dealerAccountService.getProfile(dealer.sub);
  }

  @Patch("profile")
  updateProfile(
    @CurrentDealer() dealer: DealerJwtPayload,
    @Body() dto: UpdateDealerProfileDto,
  ): Promise<DealerProfile> {
    return this.dealerAccountService.updateProfile(dealer.sub, dto);
  }

  @Get("addresses")
  listAddresses(
    @CurrentDealer() dealer: DealerJwtPayload,
  ): Promise<DealerAddress[]> {
    return this.dealerAccountService.listAddresses(dealer.sub);
  }

  @Post("addresses")
  createAddress(
    @CurrentDealer() dealer: DealerJwtPayload,
    @Body() dto: CreateDealerAddressDto,
  ): Promise<DealerAddress> {
    return this.dealerAccountService.createAddress(dealer.sub, dto);
  }

  @Patch("addresses/:id")
  updateAddress(
    @CurrentDealer() dealer: DealerJwtPayload,
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateDealerAddressDto,
  ): Promise<DealerAddress> {
    return this.dealerAccountService.updateAddress(dealer.sub, id, dto);
  }

  @Delete("addresses/:id")
  deleteAddress(
    @CurrentDealer() dealer: DealerJwtPayload,
    @Param("id", ParseIntPipe) id: number,
  ): Promise<{ message: string }> {
    return this.dealerAccountService.deleteAddress(dealer.sub, id);
  }
}
