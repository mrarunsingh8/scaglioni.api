import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import { CreateDealerApplicationDto } from "./dto/create-dealer-application.dto.js";
import { DealersService } from "./dealers.service.js";
import type { Dealer } from "./entities/dealer.entity.js";

@Controller("dealer/applications")
export class DealerApplicationsController {
  constructor(private readonly dealersService: DealersService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@Body() dto: CreateDealerApplicationDto): Promise<Dealer> {
    return this.dealersService.createApplication(dto);
  }
}
