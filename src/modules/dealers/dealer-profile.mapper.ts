import type { Dealer, DealerStatus } from "./entities/dealer.entity.js";

export interface DealerProfile {
  id: number;
  companyName: string;
  vatNumber: string;
  contactPerson: string;
  email: string;
  telephone: string;
  country: string;
  billingAddress: string;
  shopDescription: string | null;
  status: DealerStatus;
  emailVerified: boolean;
  isBlocked: boolean;
  reviewedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function toDealerProfile(dealer: Dealer): DealerProfile {
  return {
    id: dealer.id,
    companyName: dealer.companyName,
    vatNumber: dealer.vatNumber,
    contactPerson: dealer.contactPerson,
    email: dealer.email,
    telephone: dealer.telephone,
    country: dealer.country,
    billingAddress: dealer.billingAddress,
    shopDescription: dealer.shopDescription,
    status: dealer.status,
    emailVerified: dealer.emailVerified,
    isBlocked: dealer.isBlocked,
    reviewedAt: dealer.reviewedAt,
    createdAt: dealer.createdAt,
    updatedAt: dealer.updatedAt,
  };
}
