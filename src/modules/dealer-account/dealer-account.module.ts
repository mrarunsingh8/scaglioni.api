import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Dealer } from "../dealers/entities/dealer.entity.js";
import { DealerAccountController } from "./dealer-account.controller.js";
import { DealerAccountService } from "./dealer-account.service.js";
import { DealerAddress } from "./entities/dealer-address.entity.js";

@Module({
  imports: [TypeOrmModule.forFeature([Dealer, DealerAddress])],
  controllers: [DealerAccountController],
  providers: [DealerAccountService],
})
export class DealerAccountModule {}
