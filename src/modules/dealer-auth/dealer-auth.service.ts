import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { compare } from "bcryptjs";
import { Repository } from "typeorm";
import type { DealerJwtPayload } from "../../common/interfaces/authenticated-request.interface.js";
import {
  toDealerProfile,
  type DealerProfile,
} from "../dealers/dealer-profile.mapper.js";
import { Dealer } from "../dealers/entities/dealer.entity.js";
import { LoginDealerDto } from "./dto/login-dealer.dto.js";

export interface DealerSessionResponse {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
  dealer: DealerProfile;
}

@Injectable()
export class DealerAuthService {
  constructor(
    @InjectRepository(Dealer)
    private readonly dealersRepository: Repository<Dealer>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginDealerDto): Promise<DealerSessionResponse> {
    const dealer = await this.dealersRepository.findOne({
      where: { email: dto.email },
      select: {
        id: true,
        companyName: true,
        vatNumber: true,
        contactPerson: true,
        email: true,
        telephone: true,
        country: true,
        billingAddress: true,
        shopDescription: true,
        status: true,
        emailVerified: true,
        isBlocked: true,
        reviewedAt: true,
        createdAt: true,
        updatedAt: true,
        passwordHash: true,
      },
    });

    const passwordMatches =
      dealer !== null &&
      dealer.passwordHash !== null &&
      (await compare(dto.password, dealer.passwordHash));

    if (!dealer || !passwordMatches) {
      throw new UnauthorizedException("Invalid email or password");
    }

    if (dealer.status !== "approved") {
      throw new UnauthorizedException("Dealer account is not approved yet");
    }

    if (dealer.isBlocked) {
      throw new UnauthorizedException(
        "This dealer account is blocked. Please contact support.",
      );
    }

    const payload: DealerJwtPayload = {
      sub: dealer.id,
      email: dealer.email,
      type: "dealer",
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      tokenType: "Bearer",
      expiresIn: this.configService.get<string>("JWT_EXPIRES_IN", "1d"),
      dealer: toDealerProfile(dealer),
    };
  }
}
