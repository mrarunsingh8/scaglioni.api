import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  type Relation,
  UpdateDateColumn,
} from 'typeorm';
import { StatusEnum } from '../../common/enums/StatusEnum.js';
import {
  AttributeDeletePolicyEnum,
  AttributeDisplayTypeEnum,
} from '../enums/attribute.enums.js';
import { AttributeValue } from './attribute-value.entity.js';

/** An attribute such as Color, Size, Material, Heel height */
@Entity('attributes')
export class Attribute {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 100, unique: true })
  name: string;

  /** Used in product filters, e.g. ?attributes=color:Black */
  @Column({ type: 'varchar', length: 100, unique: true })
  slug: string;

  @Column({
    name: 'display_type',
    type: 'enum',
    enum: AttributeDisplayTypeEnum,
    default: AttributeDisplayTypeEnum.TEXT,
  })
  displayType: AttributeDisplayTypeEnum;

  /** true → values form product variants that carry their own stock (Color, Size) */
  @Column({ name: 'is_variant', type: 'boolean', default: false })
  isVariant: boolean;

  @Column({
    name: 'delete_policy',
    type: 'enum',
    enum: AttributeDeletePolicyEnum,
    default: AttributeDeletePolicyEnum.RESTRICT,
  })
  deletePolicy: AttributeDeletePolicyEnum;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ type: 'enum', enum: StatusEnum, default: StatusEnum.ACTIVE })
  status: StatusEnum;

  @OneToMany(() => AttributeValue, (value) => value.attribute)
  values: Relation<AttributeValue[]>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamp' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamp' })
  updatedAt: Date;
}
