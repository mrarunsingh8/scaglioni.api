import {
  AfterLoad,
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from "typeorm";
import { StatusEnum } from "../../common/enums/StatusEnum.js";
import { Group } from "../../modules/group/entities/group.entity.js"; 
import { AttributeValue } from "../../attributes/entities/attribute-value.entity.js";
import { ProductVariant } from "./product-variant.entity.js";
import {
  AvailabilityEnum,
  GenderEnum,
  SeasonEnum,
} from "../enums/product.enums.js";

@Entity("products")
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  /** URL slug, e.g. "aw-boot-03-men" */
  @Index({ unique: true })
  @Column({ type: "varchar", length: 200 })
  slug: string;

  /** Article number, e.g. "03", "D 22". Not unique: the same number is reused across models. */
  @Index()
  @Column({ name: "article_num", type: "varchar", length: 20 })
  articleNum: string;

  @Column({ type: "varchar", length: 300 })
  title: string;

  @Column({ type: "varchar", length: 3000, nullable: true })
  description: string | null;

  /** Product type, e.g. Boot, Shoe, Ankle boot, Sandal, Sneaker */
  @Index()
  @Column({ type: "varchar", length: 100 })
  type: string;

  @Index()
  @Column({ type: "enum", enum: GenderEnum })
  gender: GenderEnum;

  @Index()
  @Column({ type: "enum", enum: SeasonEnum })
  season: SeasonEnum;

  @Column({ type: "int" })
  year: number;

  /** Upper material, e.g. "Nubuck Oily", "Nappa", "Suede" */
  @Column({
    name: "upper_material",
    type: "varchar",
    length: 100,
    nullable: true,
  })
  upperMaterial: string | null;

  @Column({
    name: "lining_material",
    type: "varchar",
    length: 100,
    nullable: true,
  })
  liningMaterial: string | null;

  @Column({
    name: "sole_material",
    type: "varchar",
    length: 100,
    nullable: true,
  })
  soleMaterial: string | null;

  @Column({ type: "text", array: true, default: () => "'{}'" })
  images: string[];

  /** Wholesale price (EUR). Should only be exposed to approved dealers. */
  @Column({
    name: "wholesale_price",
    type: "numeric",
    precision: 10,
    scale: 2,
    nullable: true,
    transformer: {
      to: (v?: number | null) => v,
      from: (v?: string | null) => (v == null ? null : Number(v)),
    },
  })
  wholesalePrice: number | null;

  @Index()
  @Column({
    type: "enum",
    enum: AvailabilityEnum,
    default: AvailabilityEnum.IN_STOCK,
  })
  availability: AvailabilityEnum;

  @Column({ name: "is_featured", type: "boolean", default: false })
  isFeatured: boolean;

  @Column({ name: "is_new_arrival", type: "boolean", default: false })
  isNewArrival: boolean;

  @Column({ type: "enum", enum: StatusEnum, default: StatusEnum.ACTIVE })
  status: StatusEnum;

  /** Sole group, e.g. Boot, Hector, Olimpo, Jolly */
  @ManyToOne(() => Group, { nullable: true, onDelete: "SET NULL", eager: true })
  @JoinColumn({ name: "group_id" })
  group: Group | null;

  /** Descriptive (non-stock) attribute values, e.g. Material: Leather, Lining: Calf */
  @ManyToMany(() => AttributeValue)
  @JoinTable({
    name: "product_attribute_values",
    joinColumn: { name: "product_id", referencedColumnName: "id" },
    inverseJoinColumn: {
      name: "attribute_value_id",
      referencedColumnName: "id",
    },
  })
  attributeValues: AttributeValue[];

  /** Stock units: one per combination of variant attribute values (e.g. Brown / 42) */
  @OneToMany(() => ProductVariant, (variant) => variant.product)
  variants: Relation<ProductVariant[]>;

  /** Computed: total stock across variants (only when variants are loaded) */
  totalStock?: number;

  /** Computed: all attributes with their values, grouped, e.g. Color → [Brown, Yellow] */
  options?: ProductOption[];

  @AfterLoad()
  protected computeOptions(): void {
    if (this.variants) {
      this.totalStock = this.variants.reduce(
        (sum, v) => sum + (v.stock ?? 0),
        0,
      );
    }
    const values = [
      ...(this.attributeValues ?? []),
      ...(this.variants ?? []).flatMap((v) => v.attributeValues ?? []),
    ];
    if (!values.length || !values.every((v) => v.attribute)) return;

    const byAttribute = new Map<number, ProductOption>();
    for (const v of values) {
      let option = byAttribute.get(v.attribute.id);
      if (!option) {
        const { id, name, slug, displayType, isVariant, sortOrder } =
          v.attribute;
        option = {
          attribute: { id, name, slug, displayType, isVariant, sortOrder },
          values: [],
        };
        byAttribute.set(id, option);
      }
      if (!option.values.some((x) => x.id === v.id)) {
        option.values.push({
          id: v.id,
          value: v.value,
          hexCode: v.hexCode,
          sortOrder: v.sortOrder,
        });
      }
    }
    this.options = [...byAttribute.values()]
      .sort(
        (a, b) =>
          a.attribute.sortOrder - b.attribute.sortOrder ||
          a.attribute.name.localeCompare(b.attribute.name),
      )
      .map((o) => ({
        ...o,
        values: o.values.sort(
          (a, b) =>
            a.sortOrder - b.sortOrder ||
            a.value.localeCompare(b.value, undefined, { numeric: true }),
        ),
      }));
  }

  @CreateDateColumn({ name: "created_at", type: "timestamp" })
  createdAt: Date;

  @UpdateDateColumn({ name: "updated_at", type: "timestamp" })
  updatedAt: Date;
}

export interface ProductOption {
  attribute: {
    id: number;
    name: string;
    slug: string;
    displayType: string;
    isVariant: boolean;
    sortOrder: number;
  };
  values: {
    id: number;
    value: string;
    hexCode: string | null;
    sortOrder: number;
  }[];
}
