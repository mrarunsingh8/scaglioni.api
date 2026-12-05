import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Customer } from "../customers/entities/customer.entity.js";
import { AdminDealersController } from "./admin-dealers.controller.js";
import { DealerApplicationsController } from "./dealer-applications.controller.js";
import { DealersSeedService } from "./dealers.seed.service.js";
import { DealersService } from "./dealers.service.js";
import { Dealer } from "./entities/dealer.entity.js";

@Module({
  imports: [TypeOrmModule.forFeature([Dealer, Customer])],
  controllers: [DealerApplicationsController, AdminDealersController],
  providers: [DealersService, DealersSeedService],
})
export class DealersModule {}
