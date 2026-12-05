import { Body, Controller, HttpCode, HttpStatus, Post } from "@nestjs/common";
import {
  CustomerAuthService,
  type CustomerSessionResponse,
} from "./customer-auth.service.js";
import { LoginCustomerDto } from "./dto/login-customer.dto.js";

@Controller("dealer/auth")
export class CustomerAuthController {
  constructor(private readonly customerAuthService: CustomerAuthService) {}

  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(@Body() dto: LoginCustomerDto): Promise<CustomerSessionResponse> {
    return this.customerAuthService.login(dto);
  }
}
