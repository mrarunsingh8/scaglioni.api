import {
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
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { GenderEnum } from '../../../common/enums/GenderEnum.js';
import { Group } from '../../group/entities/group.entity.js';
import { Material } from '../../materials/entities/material.entity.js';
import { ProductColor } from './product-color.entity.js';
import { ProductImage } from './product-image.entity.js';
import { ProductSize } from './product-size.entity.js';
import {
  ProductVisibilityEnum,
  PublicationStatusEnum,
} from '../enums/product.enums.js';

export interface ProductSpecification {
  label: string;
  value: string;
}

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'article_code', type: 'varchar', length: 50, unique: true })
  articleCode: string;

  @Column({ type: 'varchar', length: 200 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Index()
  @ManyToOne(() => Group, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'group_id' })
  group: Group;

  @OneToMany(() => ProductColor, (pc) => pc.product)
  colors: Relation<ProductColor[]>;

  @OneToMany(() => ProductSize, (ps) => ps.product)
  sizes: Relation<ProductSize[]>;

  @Column({ type: 'enum', enum: GenderEnum })
  gender: GenderEnum;

  @ManyToMany(() => Material)
  @JoinTable({
    name: 'product_materials',
    joinColumn: { name: 'product_id' },
    inverseJoinColumn: { name: 'material_id' },
  })
  materials: Material[];

  @OneToMany(() => ProductImage, (pi) => pi.product)
  images: Relation<ProductImage[]>;

  @Column({ type: 'jsonb', default: () => "'[]'" })
  specifications: ProductSpecification[];

  @Column({
    type: 'enum',
    enum: ProductVisibilityEnum,
    default: ProductVisibilityEnum.VISIBLE,
  })
  visibility: ProductVisibilityEnum;

  @Index()
  @Column({
    name: 'publication_status',
    type: 'enum',
    enum: PublicationStatusEnum,
    default: PublicationStatusEnum.DRAFT,
  })
  publicationStatus: PublicationStatusEnum;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
