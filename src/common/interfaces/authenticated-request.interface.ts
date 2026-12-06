import type { Request } from "express";

export interface AdminJwtPayload {
  sub: number;
  email: string;
  role: string;
  type: "admin";
}

export interface TwoFactorChallengePayload {
  sub: number;
  type: "2fa";
}

export interface DealerJwtPayload {
  sub: number;
  email: string;
  type: "dealer";
}

export interface AuthenticatedRequest extends Request {
  admin?: AdminJwtPayload;
  dealer?: DealerJwtPayload;
}
