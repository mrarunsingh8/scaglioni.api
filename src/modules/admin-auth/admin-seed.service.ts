import { Injectable, Logger, OnApplicationBootstrap } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { InjectRepository } from "@nestjs/typeorm";
import { hash } from "bcryptjs";
import { Repository } from "typeorm";
import { Admin } from "./entities/admin.entity.js";

@Injectable()
export class AdminSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(AdminSeedService.name);

  constructor(
    @InjectRepository(Admin)
    private readonly adminsRepository: Repository<Admin>,
    private readonly configService: ConfigService,
  ) {}

  async onApplicationBootstrap(): Promise<void> {
    if (this.configService.get<string>("SEED_ADMIN") !== "true") {
      return;
    }

    const email = this.configService
      .get<string>("ADMIN_EMAIL")
      ?.trim()
      .toLowerCase();
    const password = this.configService.get<string>("ADMIN_PASSWORD");

    if (!email || !password) {
      this.logger.warn(
        "SEED_ADMIN is enabled but ADMIN_EMAIL or ADMIN_PASSWORD is missing.",
      );
      return;
    }

    const existingAdmin = await this.adminsRepository.findOne({
      where: { email },
    });

    if (existingAdmin) {
      this.logger.log(`Admin account ${email} already exists.`);
      return;
    }

    const name = this.configService.get<string>("ADMIN_NAME", "Admin");
    const [firstName, ...rest] = name.split(/\s+/).filter(Boolean);
    const lastName = rest.join(" ") || "Admin";

    const admin = this.adminsRepository.create({
      firstName: firstName ?? "Admin",
      lastName,
      email,
      phone: null,
      location: null,
      timezone: "Europe/Rome",
      role: "admin",
      isActive: true,
      twoFactorEnabled: false,
      passwordHash: await hash(password, 12),
    });

    await this.adminsRepository.save(admin);
    this.logger.log(`Seeded admin account ${email}.`);
  }
}
