import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from "@nestjs/common";
import { CurrentAdmin } from "../../common/decorators/current-admin.decorator.js";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard.js";
import type { AdminJwtPayload } from "../../common/interfaces/authenticated-request.interface.js";
import {
  AdminAuthService,
  type AdminLoginResponse,
  type AdminSessionResponse,
  type TwoFactorSetupResponse,
  type TwoFactorStateResponse,
} from "./admin-auth.service.js";
import { DisableTwoFactorDto } from "./dto/disable-two-factor.dto.js";
import { EnableTwoFactorDto } from "./dto/enable-two-factor.dto.js";
import { LoginAdminDto } from "./dto/login-admin.dto.js";
import { VerifyTwoFactorDto } from "./dto/verify-two-factor.dto.js";

@Controller("admin/auth")
export class AdminAuthController {
  constructor(private readonly adminAuthService: AdminAuthService) {}

  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginAdminDto): Promise<AdminLoginResponse> {
    return this.adminAuthService.login(dto);
  }

  @Post("2fa/verify")
  @HttpCode(HttpStatus.OK)
  verifyTwoFactor(
    @Body() dto: VerifyTwoFactorDto,
  ): Promise<AdminSessionResponse> {
    return this.adminAuthService.verifyTwoFactor(dto);
  }

  @Post("2fa/setup")
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  setupTwoFactor(
    @CurrentAdmin() admin: AdminJwtPayload,
  ): Promise<TwoFactorSetupResponse> {
    return this.adminAuthService.setupTwoFactor(admin.sub);
  }

  @Post("2fa/enable")
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  enableTwoFactor(
    @CurrentAdmin() admin: AdminJwtPayload,
    @Body() dto: EnableTwoFactorDto,
  ): Promise<TwoFactorStateResponse> {
    return this.adminAuthService.enableTwoFactor(admin.sub, dto);
  }

  @Post("2fa/disable")
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  disableTwoFactor(
    @CurrentAdmin() admin: AdminJwtPayload,
    @Body() dto: DisableTwoFactorDto,
  ): Promise<TwoFactorStateResponse> {
    return this.adminAuthService.disableTwoFactor(admin.sub, dto);
  }
}
