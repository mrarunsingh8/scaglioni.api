import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

export type DealerStatus = "pending" | "approved" | "rejected";

@Entity("dealers")
export class Dealer {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    name: "company_name",
    type: "varchar",
    length: 160,
  })
  companyName: string;

  @Column({
    name: "vat_number",
    type: "varchar",
    length: 40,
  })
  vatNumber: string;

  @Column({
    name: "contact_person",
    type: "varchar",
    length: 120,
  })
  contactPerson: string;

  @Index()
  @Column({
    type: "varchar",
    length: 160,
  })
  email: string;

  @Column({
    type: "varchar",
    length: 40,
  })
  telephone: string;

  @Column({
    type: "varchar",
    length: 80,
  })
  country: string;

  @Column({
    name: "billing_address",
    type: "text",
  })
  billingAddress: string;

  @Column({
    name: "shop_description",
    type: "text",
    nullable: true,
  })
  shopDescription: string | null;

  @Index()
  @Column({
    type: "enum",
    enum: ["pending", "approved", "rejected"],
    default: "pending",
  })
  status: DealerStatus;

  @Column({
    name: "password_hash",
    type: "varchar",
    length: 255,
    nullable: true,
    select: false,
  })
  passwordHash: string | null;

  @Column({
    name: "email_verified",
    type: "boolean",
    default: false,
  })
  emailVerified: boolean;

  @Column({
    name: "is_active",
    type: "boolean",
    default: true,
  })
  isActive: boolean;

  @Column({
    name: "is_blocked",
    type: "boolean",
    default: false,
  })
  isBlocked: boolean;

  @Column({
    name: "reviewed_at",
    type: "timestamptz",
    nullable: true,
  })
  reviewedAt: Date | null;

  @CreateDateColumn({
    name: "created_at",
    type: "timestamptz",
  })
  createdAt: Date;

  @UpdateDateColumn({
    name: "updated_at",
    type: "timestamptz",
  })
  updatedAt: Date;
}
