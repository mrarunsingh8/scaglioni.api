import type { Admin } from "./entities/admin.entity.js";

export interface AdminProfile {
  id: number;
  firstName: string;
  lastName: string;
  name: string;
  email: string;
  phone: string | null;
  location: string | null;
  timezone: string;
  role: string;
  isActive: boolean;
  twoFactorEnabled: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export function toAdminProfile(admin: Admin): AdminProfile {
  return {
    id: admin.id,
    firstName: admin.firstName,
    lastName: admin.lastName,
    name: admin.name,
    email: admin.email,
    phone: admin.phone,
    location: admin.location,
    timezone: admin.timezone,
    role: admin.role,
    isActive: admin.isActive,
    twoFactorEnabled: admin.twoFactorEnabled,
    lastLoginAt: admin.lastLoginAt,
    createdAt: admin.createdAt,
  };
}
