import { Controller, Get, Header } from "@nestjs/common";
import { SettingsService } from "./settings.service.js";

@Controller("content")
export class PublicContentController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  @Header("Cache-Control", "public, max-age=30, stale-while-revalidate=60")
  getContent() {
    return this.settingsService.getPublicContent();
  }
}
