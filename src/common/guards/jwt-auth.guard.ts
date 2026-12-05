import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type {
  AdminJwtPayload,
  AuthenticatedRequest,
} from "../interfaces/authenticated-request.interface.js";

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (request.headers.authorization ?? "").split(" ");

    if (scheme !== "Bearer" || !token) {
      throw new UnauthorizedException(
        "Missing or invalid authorization header",
      );
    }

    let payload: AdminJwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<AdminJwtPayload>(token);
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }

    if (payload.type !== "admin") {
      throw new UnauthorizedException("Invalid token subject");
    }

    request.admin = payload;
    return true;
  }
}
