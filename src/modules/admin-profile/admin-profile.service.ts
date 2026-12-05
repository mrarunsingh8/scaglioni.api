import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { compare, hash } from "bcryptjs";
import { Repository } from "typeorm";
import {
  toAdminProfile,
  type AdminProfile,
} from "../admin-auth/admin-profile.mapper.js";
import { Admin } from "../admin-auth/entities/admin.entity.js";
import { ChangePasswordDto } from "./dto/change-password.dto.js";
import { UpdateProfileDto } from "./dto/update-profile.dto.js";

const ADMIN_PROFILE_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  location: true,
  timezone: true,
  role: true,
  isActive: true,
  twoFactorEnabled: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

@Injectable()
export class AdminProfileService {
  constructor(
    @InjectRepository(Admin)
    private readonly adminsRepository: Repository<Admin>,
  ) {}

  async getProfile(adminId: number): Promise<AdminProfile> {
    const admin = await this.adminsRepository.findOne({
      where: { id: adminId },
      select: ADMIN_PROFILE_SELECT,
    });

    if (!admin) {
      throw new NotFoundException("Admin account not found");
    }

    return toAdminProfile(admin);
  }

  async updateProfile(
    adminId: number,
    dto: UpdateProfileDto,
  ): Promise<AdminProfile> {
    const admin = await this.adminsRepository.findOne({
      where: { id: adminId },
      select: ADMIN_PROFILE_SELECT,
    });

    if (!admin) {
      throw new NotFoundException("Admin account not found");
    }

    if (dto.firstName !== undefined) admin.firstName = dto.firstName.trim();
    if (dto.lastName !== undefined) admin.lastName = dto.lastName.trim();
    if (dto.phone !== undefined) admin.phone = dto.phone.trim() || null;
    if (dto.location !== undefined) {
      admin.location = dto.location.trim() || null;
    }
    if (dto.timezone !== undefined) admin.timezone = dto.timezone.trim();

    await this.adminsRepository.update(admin.id, {
      firstName: admin.firstName,
      lastName: admin.lastName,
      phone: admin.phone,
      location: admin.location,
      timezone: admin.timezone,
    });

    return toAdminProfile(admin);
  }

  async changePassword(
    adminId: number,
    dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    const admin = await this.adminsRepository.findOne({
      where: { id: adminId },
      select: {
        id: true,
        passwordHash: true,
      },
    });

    if (!admin) {
      throw new NotFoundException("Admin account not found");
    }

    const passwordMatches = await compare(
      dto.currentPassword,
      admin.passwordHash,
    );

    if (!passwordMatches) {
      throw new UnauthorizedException("Current password is incorrect");
    }

    await this.adminsRepository.update(admin.id, {
      passwordHash: await hash(dto.newPassword, 12),
    });

    return { message: "Password updated successfully" };
  }
}
