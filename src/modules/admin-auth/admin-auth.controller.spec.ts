import {
  type INestApplication,
  ValidationPipe,
  VersioningType,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { JwtService } from "@nestjs/jwt";
import request from "supertest";
import type { App } from "supertest/types.js";
import { AllExceptionsFilter } from "../../common/filters/all-exceptions.filter.js";
import { ResponseInterceptor } from "../../common/interceptors/response.interceptor.js";
import { AdminAuthController } from "./admin-auth.controller.js";
import { AdminAuthService } from "./admin-auth.service.js";

describe("AdminAuthController", () => {
  let app: INestApplication<App>;
  const login = vi.fn();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AdminAuthController],
      providers: [
        {
          provide: AdminAuthService,
          useValue: { login },
        },
        {
          provide: JwtService,
          useValue: {},
        },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.setGlobalPrefix("api");
    app.enableVersioning({
      type: VersioningType.URI,
      defaultVersion: "1",
    });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    app.useGlobalInterceptors(new ResponseInterceptor());
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    login.mockReset();
  });

  it("logs in through POST /api/v1/admin/auth/login", async () => {
    login.mockResolvedValue({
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
      },
    });

    const response = await request(app.getHttpServer())
      .post("/api/v1/admin/auth/login")
      .send({ email: "  GIULIA@SCAGLIONI.IT  ", password: "scaglioni2026" })
      .expect(200);

    expect(response.body.success).toBe(true);
    expect(response.body.data.accessToken).toBe("signed-token");
    expect(login).toHaveBeenCalledWith({
      email: "giulia@scaglioni.it",
      password: "scaglioni2026",
    });
  });

  it("rejects an invalid email with the standard error shape", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/v1/admin/auth/login")
      .send({ email: "not-an-email", password: "scaglioni2026" })
      .expect(400);

    expect(response.body.success).toBe(false);
    expect(response.body.error.statusCode).toBe(400);
    expect(response.body.error.code).toBe("BAD_REQUEST");
    expect(response.body.error.message).toBeTruthy();
  });

  it("rejects a short password", async () => {
    const response = await request(app.getHttpServer())
      .post("/api/v1/admin/auth/login")
      .send({ email: "giulia@scaglioni.it", password: "short" })
      .expect(400);

    expect(response.body.success).toBe(false);
  });
});
