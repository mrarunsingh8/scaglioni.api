import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService } from "@nestjs/jwt";
import { InjectRepository } from "@nestjs/typeorm";
import { compare } from "bcryptjs";
import { Repository } from "typeorm";
import type { CustomerJwtPayload } from "../../common/interfaces/authenticated-request.interface.js";
import { Customer } from "../customers/entities/customer.entity.js";
import { LoginCustomerDto } from "./dto/login-customer.dto.js";

export interface CustomerSessionResponse {
  accessToken: string;
  tokenType: "Bearer";
  expiresIn: string;
  customer: {
    id: number;
    name: string;
    email: string;
    emailVerified: boolean;
  };
}

@Injectable()
export class CustomerAuthService {
  constructor(
    @InjectRepository(Customer)
    private readonly customersRepository: Repository<Customer>,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  async login(dto: LoginCustomerDto): Promise<CustomerSessionResponse> {
    const customer = await this.customersRepository.findOne({
      where: { email: dto.email },
      select: {
        id: true,
        name: true,
        email: true,
        emailVerified: true,
        passwordHash: true,
      },
    });

    const passwordMatches =
      customer !== null && (await compare(dto.password, customer.passwordHash));

    if (!customer || !passwordMatches) {
      throw new UnauthorizedException("Invalid email or password");
    }

    const payload: CustomerJwtPayload = {
      sub: customer.id,
      email: customer.email,
      type: "customer",
    };

    return {
      accessToken: await this.jwtService.signAsync(payload),
      tokenType: "Bearer",
      expiresIn: this.configService.get<string>("JWT_EXPIRES_IN", "1d"),
      customer: {
        id: customer.id,
        name: customer.name,
        email: customer.email,
        emailVerified: customer.emailVerified,
      },
    };
  }
}
