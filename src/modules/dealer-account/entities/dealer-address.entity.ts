import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("dealer_addresses")
export class DealerAddress {
  @PrimaryGeneratedColumn()
  id: number;

  @Index()
  @Column({ name: "dealer_id", type: "int" })
  dealerId: number;

  @Column({ type: "varchar", length: 60, default: "Shipping" })
  label: string;

  @Column({ name: "contact_name", type: "varchar", length: 120 })
  contactName: string;

  @Column({ type: "varchar", length: 255 })
  street: string;

  @Column({ type: "varchar", length: 120 })
  city: string;

  @Column({ name: "postal_code", type: "varchar", length: 20 })
  postalCode: string;

  @Column({ type: "varchar", length: 80 })
  country: string;

  @Column({ name: "is_default", type: "boolean", default: false })
  isDefault: boolean;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt: Date;
}
