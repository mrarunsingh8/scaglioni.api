import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Dealer } from "../dealers/entities/dealer.entity.js";
import { DealerAuthController } from "./dealer-auth.controller.js";
import { DealerAuthService } from "./dealer-auth.service.js";

@Module({
  imports: [TypeOrmModule.forFeature([Dealer])],
  controllers: [DealerAuthController],
  providers: [DealerAuthService],
})
export class DealerAuthModule {}
