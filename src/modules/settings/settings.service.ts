import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { mkdirSync, unlinkSync } from "node:fs";
import { join } from "node:path";
import { Repository } from "typeorm";
import { UpdateBannerDto } from "./dto/update-banner.dto.js";
import { UpdateWebsiteSettingsDto } from "./dto/update-website-settings.dto.js";
import { WebsiteBanner } from "./entities/website-banner.entity.js";
import { WebsiteSetting } from "./entities/website-setting.entity.js";

type WebsiteSettingsDefaults = Omit<
  WebsiteSetting,
  "id" | "createdAt" | "updatedAt"
>;

const DEFAULT_SETTINGS: WebsiteSettingsDefaults = {
  brandName: "Scaglioni Calzature",
  legalName: "Scaglioni Calzature S.r.l.",
  vatNumber: "IT01234567890",
  contactEmail: "dealers@scaglioni-demo.com",
  contactPhone: "+39 0734 000 000",
  contactAddress: "Via dei Calzaturieri 12, 63811 Fermo (FM), Italy",
  announcement: "Wholesale only · Prices visible to approved dealers",
  heroEyebrow: "Autumn / Winter 2026",
  heroTitle: "Italian style and taste, for the shops that wear it best.",
  heroDescription: "The new season for retailers who love Italian style.",
  heroPrimaryLabel: "Discover the collection",
  heroPrimaryUrl: "/collections",
  heroWomenLabel: "Women",
  heroWomenUrl: "/collections/women",
  heroMenLabel: "Men",
  heroMenUrl: "/collections/men",
  featuredCollection: "Women — 2026",
  about:
    "Scaglioni Calzature is a fourth-generation family company importing genuine leather footwear from India, with a focus on comfort, price and quality.",
  footerText: "© 2026 Scaglioni Calzature. Demo website with sample content.",
};

export interface WebsitePublicContent {
  settings: WebsiteSetting;
  banners: WebsiteBanner[];
}

@Injectable()
export class SettingsService {
  private readonly uploadDir = join(process.cwd(), "uploads", "banners");
  private readonly publicContentTtlMs = 30_000;
  private publicContentCache: {
    data: WebsitePublicContent;
    expiresAt: number;
  } | null = null;

  constructor(
    @InjectRepository(WebsiteSetting)
    private readonly settingsRepository: Repository<WebsiteSetting>,
    @InjectRepository(WebsiteBanner)
    private readonly bannersRepository: Repository<WebsiteBanner>,
  ) {
    mkdirSync(this.uploadDir, { recursive: true });
  }

  async getSettings(): Promise<WebsiteSetting> {
    const rows = await this.settingsRepository.find({
      order: { id: "ASC" },
      take: 1,
    });

    if (rows[0]) {
      return rows[0];
    }

    return this.settingsRepository.save(
      this.settingsRepository.create(DEFAULT_SETTINGS),
    );
  }

  async updateSettings(
    dto: UpdateWebsiteSettingsDto,
  ): Promise<WebsiteSetting> {
    const settings = await this.getSettings();
    Object.assign(settings, dto);
    const saved = await this.settingsRepository.save(settings);
    this.publicContentCache = null;
    return saved;
  }

  listBanners(): Promise<WebsiteBanner[]> {
    return this.bannersRepository.find({
      order: { sortOrder: "ASC", createdAt: "ASC" },
    });
  }

  async createBanner(file?: Express.Multer.File): Promise<WebsiteBanner> {
    if (!file) {
      throw new BadRequestException(
        "Upload a banner image in the image field.",
      );
    }

    const highest = await this.bannersRepository
      .createQueryBuilder("banner")
      .select("MAX(banner.sortOrder)", "max")
      .getRawOne();

    const banner = this.bannersRepository.create({
      imageUrl: `/uploads/banners/${file.filename}`,
      sortOrder: (highest?.max == null ? 0 : Number(highest.max)) + 1,
      isActive: true,
    });

    const saved = await this.bannersRepository.save(banner);
    this.publicContentCache = null;
    return saved;
  }

  async updateBanner(
    id: number,
    dto: UpdateBannerDto,
  ): Promise<WebsiteBanner> {
    const banner = await this.bannersRepository.findOne({ where: { id } });

    if (!banner) {
      throw new NotFoundException("Banner not found");
    }

    Object.assign(banner, dto);
    const saved = await this.bannersRepository.save(banner);
    this.publicContentCache = null;
    return saved;
  }

  async deleteBanner(id: number): Promise<{ message: string }> {
    const banner = await this.bannersRepository.findOne({ where: { id } });

    if (!banner) {
      throw new NotFoundException("Banner not found");
    }

    await this.bannersRepository.remove(banner);
    this.deleteBannerFile(banner.imageUrl);
    this.publicContentCache = null;

    return { message: "Banner deleted successfully" };
  }

  async getPublicContent(): Promise<WebsitePublicContent> {
    const now = Date.now();

    if (this.publicContentCache && this.publicContentCache.expiresAt > now) {
      return this.publicContentCache.data;
    }

    const [settings, banners] = await Promise.all([
      this.getSettings(),
      this.bannersRepository.find({
        where: { isActive: true },
        order: { sortOrder: "ASC", createdAt: "ASC" },
      }),
    ]);

    const content: WebsitePublicContent = { settings, banners };
    this.publicContentCache = {
      data: content,
      expiresAt: now + this.publicContentTtlMs,
    };

    return content;
  }

  private deleteBannerFile(imageUrl: string): void {
    try {
      const fileName = imageUrl.split("/").pop();
      if (!fileName) return;
      unlinkSync(join(this.uploadDir, fileName));
    } catch {
      // File may already be missing; do not fail the delete.
    }
  }
}
