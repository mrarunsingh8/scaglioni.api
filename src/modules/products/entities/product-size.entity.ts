import {
  Check,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
  UpdateDateColumn,
  type Relation,
} from 'typeorm';
import { Size } from '../../sizes/entities/size.entity.js';
import type { Product } from './product.entity.js';

@Entity('product_sizes')
@Unique(['productId', 'sizeId'])
@Check('"stock" >= 0')
export class ProductSize {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'product_id', type: 'int' })
  productId: number;

  @ManyToOne('Product', (product: Product) => product.sizes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: Relation<Product>;

  @Column({ name: 'size_id', type: 'int' })
  sizeId: number;

  @ManyToOne(() => Size, { onDelete: 'RESTRICT', eager: true })
  @JoinColumn({ name: 'size_id' })
  size: Size;

  @Column({ type: 'int', default: 0 })
  stock: number;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
