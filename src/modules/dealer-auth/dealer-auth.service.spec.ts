import { UnauthorizedException } from "@nestjs/common";
import type { ConfigService } from "@nestjs/config";
import type { JwtService } from "@nestjs/jwt";
import { hash } from "bcryptjs";
import type { Repository } from "typeorm";
import { Dealer } from "../dealers/entities/dealer.entity.js";
import { DealerAuthService } from "./dealer-auth.service.js";

function makeDealer(overrides: Partial<Dealer> = {}): Dealer {
  return Object.assign(new Dealer(), {
    id: 1,
    companyName: "Calzature Bellini",
    vatNumber: "IT09876543210",
    contactPerson: "Marco Bellini",
    email: "marco@calzaturebellini.it",
    telephone: "+39 02 5550 1234",
    country: "Italy",
    billingAddress: "Via Torino 18, Milano",
    shopDescription: "Family-run boutique in Milan.",
    status: "approved",
    isBlocked: false,
    emailVerified: true,
    passwordHash: "",
    reviewedAt: new Date("2026-12-02T10:00:00.000Z"),
    createdAt: new Date("2026-12-02T10:00:00.000Z"),
    updatedAt: new Date("2026-12-02T10:00:00.000Z"),
    ...overrides,
  });
}

describe("DealerAuthService", () => {
  const password = "dealer12345";
  let passwordHash: string;
  let repository: { findOne: ReturnType<typeof vi.fn> };
  let jwtService: { signAsync: ReturnType<typeof vi.fn> };
  let configService: { get: ReturnType<typeof vi.fn> };
  let service: DealerAuthService;

  beforeAll(async () => {
    passwordHash = await hash(password, 4);
  });

  beforeEach(() => {
    repository = { findOne: vi.fn() };
    jwtService = { signAsync: vi.fn().mockResolvedValue("dealer-token") };
    configService = {
      get: vi.fn((key: string, fallback?: unknown) =>
        key === "JWT_EXPIRES_IN" ? "1d" : fallback,
      ),
    };

    service = new DealerAuthService(
      repository as unknown as Repository<Dealer>,
      jwtService as unknown as JwtService,
      configService as unknown as ConfigService,
    );
  });

  it("logs in an approved dealer", async () => {
    repository.findOne.mockResolvedValue(makeDealer({ passwordHash }));

    const result = await service.login({
      email: "marco@calzaturebellini.it",
      password,
    });

    expect(result.accessToken).toBe("dealer-token");
    expect(result.dealer).toMatchObject({
      id: 1,
      companyName: "Calzature Bellini",
      email: "marco@calzaturebellini.it",
      status: "approved",
      isBlocked: false,
      emailVerified: true,
    });
    expect(jwtService.signAsync).toHaveBeenCalledWith({
      sub: 1,
      email: "marco@calzaturebellini.it",
      type: "dealer",
    });
  });

  it("rejects a wrong password", async () => {
    repository.findOne.mockResolvedValue(makeDealer({ passwordHash }));

    await expect(
      service.login({
        email: "marco@calzaturebellini.it",
        password: "wrong-password",
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rejects a pending dealer", async () => {
    repository.findOne.mockResolvedValue(
      makeDealer({ passwordHash, status: "pending" }),
    );

    await expect(
      service.login({
        email: "marco@calzaturebellini.it",
        password,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rejects a blocked dealer", async () => {
    repository.findOne.mockResolvedValue(
      makeDealer({ passwordHash, isBlocked: true }),
    );

    await expect(
      service.login({
        email: "marco@calzaturebellini.it",
        password,
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
