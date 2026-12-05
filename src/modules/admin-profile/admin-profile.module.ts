import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { Admin } from "../admin-auth/entities/admin.entity.js";
import { AdminProfileController } from "./admin-profile.controller.js";
import { AdminProfileService } from "./admin-profile.service.js";

@Module({
  imports: [TypeOrmModule.forFeature([Admin])],
  controllers: [AdminProfileController],
  providers: [AdminProfileService],
})
export class AdminProfileModule {}
