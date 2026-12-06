import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from "typeorm";

@Entity("website_settings")
export class WebsiteSetting {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: "brand_name", type: "varchar", length: 160, default: "" })
  brandName: string;

  @Column({ name: "legal_name", type: "varchar", length: 160, default: "" })
  legalName: string;

  @Column({ name: "vat_number", type: "varchar", length: 40, default: "" })
  vatNumber: string;

  @Column({ name: "contact_email", type: "varchar", length: 160, default: "" })
  contactEmail: string;

  @Column({ name: "contact_phone", type: "varchar", length: 40, default: "" })
  contactPhone: string;

  @Column({ name: "contact_address", type: "varchar", length: 255, default: "" })
  contactAddress: string;

  @Column({ type: "varchar", length: 255, default: "" })
  announcement: string;

  @Column({ name: "hero_eyebrow", type: "varchar", length: 120, default: "" })
  heroEyebrow: string;

  @Column({ name: "hero_title", type: "varchar", length: 200, default: "" })
  heroTitle: string;

  @Column({ name: "hero_description", type: "text", default: "" })
  heroDescription: string;

  @Column({
    name: "hero_primary_label",
    type: "varchar",
    length: 80,
    default: "",
  })
  heroPrimaryLabel: string;

  @Column({
    name: "hero_primary_url",
    type: "varchar",
    length: 255,
    default: "",
  })
  heroPrimaryUrl: string;

  @Column({
    name: "hero_women_label",
    type: "varchar",
    length: 80,
    default: "",
  })
  heroWomenLabel: string;

  @Column({
    name: "hero_women_url",
    type: "varchar",
    length: 255,
    default: "",
  })
  heroWomenUrl: string;

  @Column({
    name: "hero_men_label",
    type: "varchar",
    length: 80,
    default: "",
  })
  heroMenLabel: string;

  @Column({
    name: "hero_men_url",
    type: "varchar",
    length: 255,
    default: "",
  })
  heroMenUrl: string;

  @Column({
    name: "featured_collection",
    type: "varchar",
    length: 160,
    default: "",
  })
  featuredCollection: string;

  @Column({ type: "text", default: "" })
  about: string;

  @Column({ name: "footer_text", type: "varchar", length: 255, default: "" })
  footerText: string;

  @CreateDateColumn({ name: "created_at", type: "timestamptz" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamptz" })
  updatedAt: Date;
}
