import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("admins")
export class Admin {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({
    name: "first_name",
    type: "varchar",
    length: 80,
  })
  firstName: string;

  @Column({
    name: "last_name",
    type: "varchar",
    length: 80,
  })
  lastName: string;

  get name(): string {
    return `${this.firstName} ${this.lastName}`.trim();
  }

  @Column({
    type: "varchar",
    length: 160,
    unique: true,
  })
  email: string;

  @Column({
    name: "password_hash",
    type: "varchar",
    length: 255,
    select: false,
  })
  passwordHash: string;

  @Column({
    type: "varchar",
    length: 32,
    nullable: true,
  })
  phone: string | null;

  @Column({
    type: "varchar",
    length: 120,
    nullable: true,
  })
  location: string | null;

  @Column({
    type: "varchar",
    length: 64,
    default: "Europe/Rome",
  })
  timezone: string;

  @Column({
    type: "varchar",
    length: 40,
    default: "admin",
  })
  role: string;

  @Column({
    name: "is_active",
    type: "boolean",
    default: true,
  })
  isActive: boolean;

  @Column({
    name: "two_factor_enabled",
    type: "boolean",
    default: false,
  })
  twoFactorEnabled: boolean;

  @Column({
    name: "two_factor_secret",
    type: "varchar",
    length: 512,
    nullable: true,
    select: false,
  })
  twoFactorSecret: string | null;

  @Column({
    name: "last_login_at",
    type: "timestamptz",
    nullable: true,
  })
  lastLoginAt: Date | null;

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
