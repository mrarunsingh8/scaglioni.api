import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard.js";
import {
  DealersService,
  type ApproveDealerResult,
} from "./dealers.service.js";
import { ListDealersQueryDto } from "./dto/list-dealers-query.dto.js";
import type { Dealer } from "./entities/dealer.entity.js";

@Controller("admin/dealers")
@UseGuards(JwtAuthGuard)
export class AdminDealersController {
  constructor(private readonly dealersService: DealersService) {}

  @Get()
  findAll(@Query() query: ListDealersQueryDto): Promise<Dealer[]> {
    return this.dealersService.findAll(query);
  }

  @Get(":id")
  findOne(@Param("id", ParseIntPipe) id: number): Promise<Dealer> {
    return this.dealersService.findOne(id);
  }

  @Post(":id/approve")
  @HttpCode(HttpStatus.OK)
  approve(
    @Param("id", ParseIntPipe) id: number,
  ): Promise<ApproveDealerResult> {
    return this.dealersService.approve(id);
  }

  @Post(":id/reject")
  @HttpCode(HttpStatus.OK)
  reject(@Param("id", ParseIntPipe) id: number): Promise<Dealer> {
    return this.dealersService.reject(id);
  }

  @Post(":id/block")
  @HttpCode(HttpStatus.OK)
  block(@Param("id", ParseIntPipe) id: number): Promise<Dealer> {
    return this.dealersService.block(id);
  }

  @Post(":id/unblock")
  @HttpCode(HttpStatus.OK)
  unblock(@Param("id", ParseIntPipe) id: number): Promise<Dealer> {
    return this.dealersService.unblock(id);
  }
}
