import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import type {
  AuthenticatedRequest,
  DealerJwtPayload,
} from "../interfaces/authenticated-request.interface.js";

@Injectable()
export class DealerJwtGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const [scheme, token] = (request.headers.authorization ?? "").split(" ");

    if (scheme !== "Bearer" || !token) {
      throw new UnauthorizedException(
        "Missing or invalid authorization header",
      );
    }

    let payload: DealerJwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<DealerJwtPayload>(token);
    } catch {
      throw new UnauthorizedException("Invalid or expired token");
    }

    if (payload.type !== "dealer") {
      throw new UnauthorizedException("Invalid token subject");
    }

    request.dealer = payload;
    return true;
  }
}
