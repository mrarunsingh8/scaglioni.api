import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import {
  DealerAuthService,
  type DealerSessionResponse,
} from "./dealer-auth.service.js";
import { LoginDealerDto } from "./dto/login-dealer.dto.js";

@Controller("dealer/auth")
export class DealerAuthController {
  constructor(private readonly dealerAuthService: DealerAuthService) {}

  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginDealerDto): Promise<DealerSessionResponse> {
    return this.dealerAuthService.login(dto);
  }
}
