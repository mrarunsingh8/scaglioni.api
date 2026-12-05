import { UnauthorizedException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import type { JwtService } from "@nestjs/jwt";
import { hash } from "bcryptjs";
import type { Repository } from "typeorm";
import { Customer } from "../customers/entities/customer.entity.js";
import { CustomerAuthService } from "./customer-auth.service.js";

describe("CustomerAuthService", () => {
  const password = "temporaryPass123";
  let passwordHash: string;
  let repository: { findOne: ReturnType<typeof vi.fn> };
  let jwtService: { signAsync: ReturnType<typeof vi.fn> };
  let configService: { get: ReturnType<typeof vi.fn> };
  let service: CustomerAuthService;

  beforeAll(async () => {
    passwordHash = await hash(password, 4);
  });

  beforeEach(() => {
    repository = { findOne: vi.fn() };
    jwtService = { signAsync: vi.fn().mockResolvedValue("customer-token") };
    configService = {
      get: vi.fn((key: string, fallback?: unknown) =>
        key === "JWT_EXPIRES_IN" ? "1d" : fallback,
      ),
    };

    service = new CustomerAuthService(
      repository as unknown as Repository<Customer>,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    );
  });

  it("logs in an approved customer", async () => {
    repository.findOne.mockResolvedValue({
      id: 5,
      name: "Calzature Bellini",
      email: "marco@calzaturebellini.it",
      emailVerified: true,
      passwordHash,
    });

    const result = await service.login({
      email: "marco@calzaturebellini.it",
      password,
    });

    expect(result).toEqual({
      accessToken: "customer-token",
      tokenType: "Bearer",
      expiresIn: "1d",
      customer: {
        id: 5,
        name: "Calzature Bellini",
        email: "marco@calzaturebellini.it",
        emailVerified: true,
      },
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 5,
      email: "marco@calzaturebellini.it",
      type: "customer",
    });
  });

  it("rejects a wrong password", async () => {
    repository.findOne.mockResolvedValue({
      id: 5,
      name: "Calzature Bellini",
      email: "marco@calzaturebellini.it",
      emailVerified: true,
      passwordHash,
    });

    await expect(
      service.login({
        email: "marco@calzaturebellini.it",
        password: "wrong-password",
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rejects an unknown customer", async () => {
    repository.findOne.mockResolvedValue(null);

    await expect(
      service.login({ email: "missing@example.com", password }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
