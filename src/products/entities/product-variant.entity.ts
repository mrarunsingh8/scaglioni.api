import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { StatusEnum } from '../../common/enums/StatusEnum.js';
import { AttributeValue } from '../../attributes/entities/attribute-value.entity.js';
import { Product } from './product.entity.js';

/** A stock unit of a product, e.g. Boot 03 · Brown · 42 */
@Entity('product_variants')
@Index(['productId', 'combinationKey'], { unique: true })
export class ProductVariant {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'product_id', type: 'int' })
  productId: number;

  @ManyToOne(() => Product, (product) => product.variants, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: Relation<Product>;

  @Column({ type: 'varchar', length: 150, unique: true })
  sku: string;

  @Column({ type: 'int', default: 0 })
  stock: number;

  /** Optional price override; falls back to the product's wholesale price */
  @Column({
    name: 'wholesale_price',
    type: 'numeric',
    precision: 10,
    scale: 2,
    nullable: true,
    transformer: {
      to: (v?: number | null) => v,
      from: (v?: string | null) => (v == null ? null : Number(v)),
    },
  })
  wholesalePrice: number | null;

  @Column({ type: 'enum', enum: StatusEnum, default: StatusEnum.ACTIVE })
  status: StatusEnum;

  /** Sorted attribute value ids, e.g. "3-12"; prevents duplicate combinations per product */
  @Column({
    name: 'combination_key',
    type: 'varchar',
    length: 255,
    select: false,
  })
  combinationKey: string;

  @ManyToMany(() => AttributeValue)
  @JoinTable({
    name: 'variant_attribute_values',
    joinColumn: { name: 'variant_id', referencedColumnName: 'id' },
    inverseJoinColumn: {
      name: 'attribute_value_id',
      referencedColumnName: 'id',
    },
  })
  attributeValues: AttributeValue[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
