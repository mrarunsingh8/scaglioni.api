import { UnauthorizedException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import type { JwtService } from "@nestjs/jwt";
import { hash } from "bcryptjs";
import { OTP } from "otplib";
import type { Repository } from "typeorm";
import { decryptSecret, encryptSecret } from "../../common/utils/encryption.js";
import { AdminAuthService } from "./admin-auth.service.js";
import { Admin } from "./entities/admin.entity.js";

const ENCRYPTION_KEY = "test-encryption-key";
const otp = new OTP({ strategy: "totp" });

function makeAdmin(overrides: Partial<Admin> = {}): Admin {
  return Object.assign(new Admin(), {
    id: 1,
    firstName: "Giulia",
    lastName: "Conti",
    email: "giulia@scaglioni.it",
    passwordHash: "",
    phone: "+39 02 5550 8912",
    location: "Milan, Italy",
    timezone: "Europe/Rome",
    role: "admin",
    isActive: true,
    twoFactorEnabled: false,
    twoFactorSecret: null,
    lastLoginAt: null,
    createdAt: new Date("2021-03-01T10:00:00.000Z"),
    updatedAt: new Date("2026-12-04T09:24:00.000Z"),
    ...overrides,
  });
}

describe("AdminAuthService", () => {
  const password = "scaglioni2026";

  let passwordHash: string;
  let repository: {
    findOne: ReturnType<typeof vi.fn>;
    update: ReturnType<typeof vi.fn>;
  };
  let jwtService: {
    signAsync: ReturnType<typeof vi.fn>;
    verifyAsync: ReturnType<typeof vi.fn>;
  };
  let configService: {
    get: ReturnType<typeof vi.fn>;
    getOrThrow: ReturnType<typeof vi.fn>;
  };
  let service: AdminAuthService;

  beforeAll(async () => {
    passwordHash = await hash(password, 4);
  });

  beforeEach(() => {
    repository = {
      findOne: vi.fn(),
      update: vi.fn().mockResolvedValue(undefined),
    };
    jwtService = {
      signAsync: vi.fn().mockResolvedValue("signed-token"),
      verifyAsync: vi.fn(),
    };
    configService = {
      get: vi.fn((key: string, fallback?: unknown) =>
        key === "JWT_EXPIRES_IN" ? "1d" : fallback,
      ),
      getOrThrow: vi.fn(() => ENCRYPTION_KEY),
    };

    service = new AdminAuthService(
      repository as unknown as Repository<Admin>,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    );
  });

  it("returns an access token for valid credentials without 2FA", async () => {
    repository.findOne.mockResolvedValue(makeAdmin({ passwordHash }));

    const result = await service.login({
      email: "giulia@scaglioni.it",
      password,
    });

    expect(result).toMatchObject({
      requiresTwoFactor: false,
      accessToken: "signed-token",
      tokenType: "Bearer",
      expiresIn: "1d",
      admin: {
        id: 1,
        firstName: "Giulia",
        lastName: "Conti",
        name: "Giulia Conti",
        email: "giulia@scaglioni.it",
        role: "admin",
        twoFactorEnabled: false,
      },
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 1,
      email: "giulia@scaglioni.it",
      role: "admin",
      type: "admin",
    });
    expect(repository.update).toHaveBeenCalledWith(1, {
      lastLoginAt: expect.any(Date),
    });
  });

  it("returns a challenge token when 2FA is enabled", async () => {
    repository.findOne.mockResolvedValue(
      makeAdmin({ passwordHash, twoFactorEnabled: true }),
    );
    jwtService.signAsync.mockResolvedValue("challenge-token");

    const result = await service.login({
      email: "giulia@scaglioni.it",
      password,
    });

    expect(result).toEqual({
      requiresTwoFactor: true,
      challengeToken: "challenge-token",
      expiresIn: "5m",
    });
    expect(repository.update).not.toHaveBeenCalled();
  });

  it("verifies a valid 2FA code and creates a session", async () => {
    const secret = otp.generateSecret();
    const encryptedSecret = encryptSecret(secret, ENCRYPTION_KEY);
    const code = await otp.generate({ secret });

    repository.findOne.mockResolvedValue(
      makeAdmin({
        passwordHash,
        twoFactorEnabled: true,
        twoFactorSecret: encryptedSecret,
      }),
    );
    jwtService.verifyAsync.mockResolvedValue({ sub: 1, type: "2fa" });

    const result = await service.verifyTwoFactor({
      challengeToken: "challenge-token",
      code,
    });

    expect(result.requiresTwoFactor).toBe(false);
    expect(result.accessToken).toBe("signed-token");
    expect(repository.update).toHaveBeenCalledWith(1, {
      lastLoginAt: expect.any(Date),
    });
  });

  it("rejects an invalid 2FA code", async () => {
    const secret = otp.generateSecret();

    repository.findOne.mockResolvedValue(
      makeAdmin({
        passwordHash,
        twoFactorEnabled: true,
        twoFactorSecret: encryptSecret(secret, ENCRYPTION_KEY),
      }),
    );
    jwtService.verifyAsync.mockResolvedValue({ sub: 1, type: "2fa" });

    await expect(
      service.verifyTwoFactor({
        challengeToken: "challenge-token",
        code: "000000",
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("creates a pending 2FA secret during setup", async () => {
    repository.findOne.mockResolvedValue(makeAdmin({ passwordHash }));

    const result = await service.setupTwoFactor(1);

    expect(result.secret).toHaveLength(32);
    expect(result.otpauthUrl).toContain("otpauth://totp/");
    expect(result.otpauthUrl).toContain("Scaglioni%20Admin");

    const updatePayload = repository.update.mock.calls[0]?.[1] as {
      twoFactorSecret: string;
    };
    expect(decryptSecret(updatePayload.twoFactorSecret, ENCRYPTION_KEY)).toBe(
      result.secret,
    );
  });

  it("rejects a wrong password", async () => {
    repository.findOne.mockResolvedValue(makeAdmin({ passwordHash }));

    await expect(
      service.login({ email: "giulia@scaglioni.it", password: "wrong-password" }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rejects an unknown admin", async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(
      service.login({ email: "missing@scaglioni.it", password }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rejects an inactive admin", async () => {
    repository.findOne.mockResolvedValue(
      makeAdmin({ passwordHash, isActive: false }),
    );

    await expect(
      service.login({ email: "giulia@scaglioni.it", password }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
