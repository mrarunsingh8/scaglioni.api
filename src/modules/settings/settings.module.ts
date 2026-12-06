import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AdminSettingsController } from "./admin-settings.controller.js";
import { WebsiteBanner } from "./entities/website-banner.entity.js";
import { WebsiteSetting } from "./entities/website-setting.entity.js";
import { PublicContentController } from "./public-content.controller.js";
import { SettingsService } from "./settings.service.js";

@Module({
  imports: [TypeOrmModule.forFeature([WebsiteSetting, WebsiteBanner])],
  controllers: [AdminSettingsController, PublicContentController],
  providers: [SettingsService],
})
export class SettingsModule {}
