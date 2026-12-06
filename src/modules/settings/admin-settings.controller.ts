import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { randomBytes } from "node:crypto";
import { mkdirSync } from "node:fs";
import { extname, join } from "node:path";
import { diskStorage } from "multer";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard.js";
import { UpdateBannerDto } from "./dto/update-banner.dto.js";
import { UpdateWebsiteSettingsDto } from "./dto/update-website-settings.dto.js";
import { SettingsService } from "./settings.service.js";

const ALLOWED_BANNER_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BANNER_SIZE = 5 * 1024 * 1024;

const bannerStorage = diskStorage({
  destination: (_request, _file, callback) => {
    const directory = join(process.cwd(), "uploads", "banners");
    mkdirSync(directory, { recursive: true });
    callback(null, directory);
  },
  filename: (_request, file, callback) => {
    const extension = extname(file.originalname).toLowerCase() || ".jpg";
    callback(
      null,
      `banner-${Date.now()}-${randomBytes(4).toString("hex")}${extension}`,
    );
  },
});

function bannerFileFilter(
  _request: unknown,
  file: Express.Multer.File,
  callback: (error: Error | null, acceptFile: boolean) => void,
) {
  if (!ALLOWED_BANNER_TYPES.includes(file.mimetype)) {
    callback(
      new BadRequestException("Only JPG, PNG or WEBP banner images are allowed"),
      false,
    );
    return;
  }

  callback(null, true);
}

@Controller("admin/settings")
@UseGuards(JwtAuthGuard)
export class AdminSettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get("website")
  getSettings() {
    return this.settingsService.getSettings();
  }

  @Patch("website")
  updateSettings(@Body() dto: UpdateWebsiteSettingsDto) {
    return this.settingsService.updateSettings(dto);
  }

  @Get("banners")
  listBanners() {
    return this.settingsService.listBanners();
  }

  @Post("banners")
  @UseInterceptors(
    FileInterceptor("image", {
      storage: bannerStorage,
      fileFilter: bannerFileFilter,
      limits: { fileSize: MAX_BANNER_SIZE },
    }),
  )
  createBanner(@UploadedFile() file?: Express.Multer.File) {
    return this.settingsService.createBanner(file);
  }

  @Patch("banners/:id")
  updateBanner(
    @Param("id", ParseIntPipe) id: number,
    @Body() dto: UpdateBannerDto,
  ) {
    return this.settingsService.updateBanner(id, dto);
  }

  @Delete("banners/:id")
  deleteBanner(@Param("id", ParseIntPipe) id: number) {
    return this.settingsService.deleteBanner(id);
  }
}
