import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { StatusEnum } from '../../common/enums/StatusEnum.js';
import { Attribute } from './attribute.entity.js';

/** One value of an attribute, e.g. Color → "Brown", Size → "42" */
@Entity('attribute_values')
@Index(['attributeId', 'value'], { unique: true })
export class AttributeValue {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'attribute_id', type: 'int' })
  attributeId: number;

  @ManyToOne(() => Attribute, (attribute) => attribute.values, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'attribute_id' })
  attribute: Relation<Attribute>;

  @Column({ type: 'varchar', length: 100 })
  value: string;

  /** Swatch colour for color attributes, e.g. "#6B4226" */
  @Column({ name: 'hex_code', type: 'varchar', length: 7, nullable: true })
  hexCode: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ type: 'enum', enum: StatusEnum, default: StatusEnum.ACTIVE })
  status: StatusEnum;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
