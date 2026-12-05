import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { compare } from "bcryptjs";
import { OTP } from "otplib";
import { Repository } from "typeorm";
import type {
  AdminJwtPayload,
  TwoFactorChallengePayload,
} from "../../common/interfaces/authenticated-request.interface.js";
import { decryptSecret, encryptSecret } from "../../common/utils/encryption.js";
import { toAdminProfile, type AdminProfile } from "./admin-profile.mapper.js";
import { DisableTwoFactorDto } from "./dto/disable-two-factor.dto.js";
import { EnableTwoFactorDto } from "./dto/enable-two-factor.dto.js";
import { LoginAdminDto } from "./dto/login-admin.dto.js";
import { VerifyTwoFactorDto } from "./dto/verify-two-factor.dto.js";
import { Admin } from "./entities/admin.entity.js";

const TWO_FACTOR_ISSUER = "Scaglioni Admin";
const TWO_FACTOR_CHALLENGE_TTL = "5m";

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

export interface AdminSessionResponse {
  requiresTwoFactor: false;
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
  admin: AdminProfile;
}

export interface TwoFactorRequiredResponse {
  requiresTwoFactor: true;
  challengeToken: string;
  expiresIn: string;
}

export type AdminLoginResponse =
  | AdminSessionResponse
  | TwoFactorRequiredResponse;

export interface TwoFactorSetupResponse {
  secret: string;
  otpauthUrl: string;
}

export interface TwoFactorStateResponse {
  twoFactorEnabled: boolean;
}

@Injectable()
export class AdminAuthService {
  private readonly otp = new OTP({ strategy: "totp" });

  constructor(
    @InjectRepository(Admin)
    private readonly adminsRepository: Repository<Admin>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginAdminDto): Promise<AdminLoginResponse> {
    const admin = await this.adminsRepository.findOne({
      where: { email: dto.email },
      select: {
        ...ADMIN_PROFILE_SELECT,
        passwordHash: true,
      },
    });

    const passwordMatches =
      admin !== null && (await compare(dto.password, admin.passwordHash));

    if (!admin || !admin.isActive || !passwordMatches) {
      throw new UnauthorizedException("Invalid email or password");
    }

    if (admin.twoFactorEnabled) {
      const payload: TwoFactorChallengePayload = {
        sub: admin.id,
        type: "2fa",
      };

      return {
        requiresTwoFactor: true,
        challengeToken: await this.jwtService.signAsync(payload, {
          expiresIn: TWO_FACTOR_CHALLENGE_TTL,
        }),
        expiresIn: TWO_FACTOR_CHALLENGE_TTL,
      };
    }

    return this.createSession(admin);
  }

  async verifyTwoFactor(
    dto: VerifyTwoFactorDto,
  ): Promise<AdminSessionResponse> {
    let payload: TwoFactorChallengePayload;
    try {
      payload = await this.jwtService.verifyAsync<TwoFactorChallengePayload>(
        dto.challengeToken,
      );
    } catch {
      throw new UnauthorizedException("Invalid or expired login session");
    }

    if (payload.type !== "2fa") {
      throw new UnauthorizedException("Invalid login session");
    }

    const admin = await this.adminsRepository.findOne({
      where: { id: payload.sub },
      select: {
        ...ADMIN_PROFILE_SELECT,
        twoFactorSecret: true,
      },
    });

    if (!admin || !admin.isActive || !admin.twoFactorEnabled) {
      throw new UnauthorizedException(
        "Two-factor authentication is not available for this account",
      );
    }

    if (!admin.twoFactorSecret) {
      throw new UnauthorizedException("Two-factor authentication is not set up");
    }

    const secret = this.decryptTwoFactorSecret(admin.twoFactorSecret);
    const isValid = await this.verifyTotp(secret, dto.code);

    if (!isValid) {
      throw new UnauthorizedException("Invalid authentication code");
    }

    return this.createSession(admin);
  }

  async setupTwoFactor(adminId: number): Promise<TwoFactorSetupResponse> {
    const admin = await this.adminsRepository.findOne({
      where: { id: adminId },
      select: {
        ...ADMIN_PROFILE_SELECT,
        twoFactorSecret: true,
      },
    });

    if (!admin) {
      throw new NotFoundException("Admin account not found");
    }

    if (admin.twoFactorEnabled) {
      throw new BadRequestException(
        "Two-factor authentication is already enabled",
      );
    }

    const secret = this.otp.generateSecret();
    const encryptedSecret = this.encryptTwoFactorSecret(secret);

    await this.adminsRepository.update(admin.id, {
      twoFactorSecret: encryptedSecret,
      twoFactorEnabled: false,
    });

    return {
      secret,
      otpauthUrl: this.otp.generateURI({
        issuer: TWO_FACTOR_ISSUER,
        label: admin.email,
        secret,
      }),
    };
  }

  async enableTwoFactor(
    adminId: number,
    dto: EnableTwoFactorDto,
  ): Promise<TwoFactorStateResponse> {
    const admin = await this.adminsRepository.findOne({
      where: { id: adminId },
      select: {
        ...ADMIN_PROFILE_SELECT,
        twoFactorSecret: true,
      },
    });

    if (!admin) {
      throw new NotFoundException("Admin account not found");
    }

    if (admin.twoFactorEnabled) {
      throw new BadRequestException(
        "Two-factor authentication is already enabled",
      );
    }

    if (!admin.twoFactorSecret) {
      throw new BadRequestException("Start two-factor setup first");
    }

    const secret = this.decryptTwoFactorSecret(admin.twoFactorSecret);
    const isValid = await this.verifyTotp(secret, dto.code);

    if (!isValid) {
      throw new BadRequestException("Invalid authentication code");
    }

    await this.adminsRepository.update(admin.id, {
      twoFactorEnabled: true,
    });

    return { twoFactorEnabled: true };
  }

  async disableTwoFactor(
    adminId: number,
    dto: DisableTwoFactorDto,
  ): Promise<TwoFactorStateResponse> {
    const admin = await this.adminsRepository.findOne({
      where: { id: adminId },
      select: {
        ...ADMIN_PROFILE_SELECT,
        passwordHash: true,
        twoFactorSecret: true,
      },
    });

    if (!admin) {
      throw new NotFoundException("Admin account not found");
    }

    if (!admin.twoFactorEnabled || !admin.twoFactorSecret) {
      throw new BadRequestException(
        "Two-factor authentication is not enabled",
      );
    }

    const passwordMatches = await compare(dto.password, admin.passwordHash);

    if (!passwordMatches) {
      throw new UnauthorizedException("Invalid password");
    }

    const secret = this.decryptTwoFactorSecret(admin.twoFactorSecret);
    const isValid = await this.verifyTotp(secret, dto.code);

    if (!isValid) {
      throw new BadRequestException("Invalid authentication code");
    }

    await this.adminsRepository.update(admin.id, {
      twoFactorEnabled: false,
      twoFactorSecret: null,
    });

    return { twoFactorEnabled: false };
  }

  private async createSession(admin: Admin): Promise<AdminSessionResponse> {
    const lastLoginAt = new Date();

    await this.adminsRepository.update(admin.id, { lastLoginAt });
    admin.lastLoginAt = lastLoginAt;

    const payload: AdminJwtPayload = {
      sub: admin.id,
      email: admin.email,
      role: admin.role,
      type: "admin",
    };

    return {
      requiresTwoFactor: false,
      accessToken: await this.jwtService.signAsync(payload),
      tokenType: "Bearer",
      expiresIn: this.configService.get<string>("JWT_EXPIRES_IN", "1d"),
      admin: toAdminProfile(admin),
    };
  }

  private async verifyTotp(secret: string, code: string): Promise<boolean> {
    const result = await this.otp.verify({
      secret,
      token: code,
      epochTolerance: 30,
    });

    return result.valid;
  }

  private encryptTwoFactorSecret(secret: string): string {
    return encryptSecret(
      secret,
      this.configService.getOrThrow<string>("TWO_FACTOR_ENCRYPTION_KEY"),
    );
  }

  private decryptTwoFactorSecret(encryptedSecret: string): string {
    return decryptSecret(
      encryptedSecret,
      this.configService.getOrThrow<string>("TWO_FACTOR_ENCRYPTION_KEY"),
    );
  }
}
