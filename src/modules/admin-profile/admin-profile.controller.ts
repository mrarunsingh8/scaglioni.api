import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentAdmin } from "../../common/decorators/current-admin.decorator.js";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard.js";
import type { AdminJwtPayload } from "../../common/interfaces/authenticated-request.interface.js";
import type { AdminProfile } from "../admin-auth/admin-profile.mapper.js";
import { AdminProfileService } from "./admin-profile.service.js";
import { ChangePasswordDto } from "./dto/change-password.dto.js";
import { UpdateProfileDto } from "./dto/update-profile.dto.js";

@Controller("admin/profile")
@UseGuards(JwtAuthGuard)
export class AdminProfileController {
  constructor(private readonly adminProfileService: AdminProfileService) {}

  @Get()
  getProfile(@CurrentAdmin() admin: AdminJwtPayload): Promise<AdminProfile> {
    return this.adminProfileService.getProfile(admin.sub);
  }

  @Patch()
  updateProfile(
    @CurrentAdmin() admin: AdminJwtPayload,
    @Body() dto: UpdateProfileDto,
  ): Promise<AdminProfile> {
    return this.adminProfileService.updateProfile(admin.sub, dto);
  }

  @Post("change-password")
  @HttpCode(HttpStatus.OK)
  changePassword(
    @CurrentAdmin() admin: AdminJwtPayload,
    @Body() dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    return this.adminProfileService.changePassword(admin.sub, dto);
  }
}
