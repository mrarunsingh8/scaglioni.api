import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, FindOptionsWhere, Not, Repository } from 'typeorm';
import { Attribute } from './entities/attribute.entity.js';
import { AttributeValue } from './entities/attribute-value.entity.js';
import { CreateAttributeDto } from './dto/create-attribute.dto.js';
import { UpdateAttributeDto } from './dto/update-attribute.dto.js';
import { QueryAttributeDto } from './dto/query-attribute.dto.js';
import { CreateAttributeValueDto } from './dto/create-attribute-value.dto.js';
import { UpdateAttributeValueDto } from './dto/update-attribute-value.dto.js';
import { AttributeDeletePolicyEnum } from './enums/attribute.enums.js';
import { slugify } from '../common/utils/slugify.js';

export interface AttributeUsage {
  products: number;
  variants: number;
}

@Injectable()
export class AttributesService {
  constructor(
    @InjectRepository(Attribute)
    private readonly attributeRepository: Repository<Attribute>,
    @InjectRepository(AttributeValue)
    private readonly valueRepository: Repository<AttributeValue>,
    private readonly dataSource: DataSource,
  ) {}

  // ───────────────────────── Attributes ─────────────────────────

  async create(dto: CreateAttributeDto): Promise<Attribute> {
    const slug = dto.slug ?? slugify(dto.name);
    await this.assertAttributeUnique(dto.name, slug);
    this.assertPolicy(
      dto.isVariant ?? false,
      dto.deletePolicy ?? AttributeDeletePolicyEnum.RESTRICT,
    );

    const attribute = this.attributeRepository.create({ ...dto, slug });
    return this.attributeRepository.save(attribute);
  }

  findAll(query: QueryAttributeDto): Promise<Attribute[]> {
    const where: FindOptionsWhere<Attribute> = {};
    if (query.status) where.status = query.status;
    if (query.isVariant !== undefined) where.isVariant = query.isVariant;

    return this.attributeRepository.find({
      where,
      relations: query.withValues ? { values: true } : {},
      order: {
        sortOrder: 'ASC',
        name: 'ASC',
        values: { sortOrder: 'ASC', value: 'ASC' },
      },
    });
  }

  async findOne(id: number): Promise<Attribute> {
    const attribute = await this.attributeRepository.findOne({
      where: { id },
      relations: { values: true },
      order: { values: { sortOrder: 'ASC', value: 'ASC' } },
    });
    if (!attribute) throw new NotFoundException('Attribute not found');
    return attribute;
  }

  async update(id: number, dto: UpdateAttributeDto): Promise<Attribute> {
    const attribute = await this.findOne(id);

    const name = dto.name ?? attribute.name;
    const slug = dto.slug ?? attribute.slug;
    if (name !== attribute.name || slug !== attribute.slug) {
      await this.assertAttributeUnique(name, slug, id);
    }

    const isVariant = dto.isVariant ?? attribute.isVariant;
    const deletePolicy = dto.deletePolicy ?? attribute.deletePolicy;
    this.assertPolicy(isVariant, deletePolicy);

    if (isVariant !== attribute.isVariant) {
      const usage = await this.getUsage(attribute.values.map((v) => v.id));
      if (usage.products || usage.variants) {
        throw new ConflictException(
          `Cannot change the stock setting of "${attribute.name}": its values are used by ${usage.products} product(s) and ${usage.variants} variant(s)`,
        );
      }
    }

    const { values: _values, ...rest } = attribute;
    await this.attributeRepository.save({ ...rest, ...dto, slug });
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ message: string }> {
    const attribute = await this.findOne(id);
    const usage = await this.getUsage(attribute.values.map((v) => v.id));
    this.assertDeletable(attribute, usage, `attribute "${attribute.name}"`);

    // Values cascade in the DB; product mappings of DETACH attributes cascade too.
    await this.attributeRepository.remove(attribute);
    return { message: 'Attribute deleted successfully' };
  }

  // ───────────────────────── Values ─────────────────────────

  async findValues(attributeId: number): Promise<AttributeValue[]> {
    await this.getAttribute(attributeId);
    return this.valueRepository.find({
      where: { attributeId },
      order: { sortOrder: 'ASC', value: 'ASC' },
    });
  }

  async createValue(
    attributeId: number,
    dto: CreateAttributeValueDto,
  ): Promise<AttributeValue> {
    const attribute = await this.getAttribute(attributeId);
    await this.assertValueUnique(attributeId, dto.value);
    const value = this.valueRepository.create({
      ...dto,
      attributeId,
      attribute,
    });
    return this.valueRepository.save(value);
  }

  async findValue(id: number): Promise<AttributeValue> {
    const value = await this.valueRepository.findOne({
      where: { id },
      relations: { attribute: true },
    });
    if (!value) throw new NotFoundException('Attribute value not found');
    return value;
  }

  async updateValue(
    id: number,
    dto: UpdateAttributeValueDto,
  ): Promise<AttributeValue> {
    const value = await this.findValue(id);
    if (dto.value && dto.value !== value.value) {
      await this.assertValueUnique(value.attributeId, dto.value, id);
    }
    Object.assign(value, dto);
    return this.valueRepository.save(value);
  }

  async removeValue(id: number): Promise<{ message: string }> {
    const value = await this.findValue(id);
    const usage = await this.getUsage([id]);
    this.assertDeletable(
      value.attribute,
      usage,
      `${value.attribute.name} "${value.value}"`,
    );

    await this.valueRepository.remove(value);
    return { message: 'Attribute value deleted successfully' };
  }

  /** How many products / variants use the given value ids */
  async getUsage(valueIds: number[]): Promise<AttributeUsage> {
    if (!valueIds.length) return { products: 0, variants: 0 };
    const [row] = (await this.dataSource.query(
      `SELECT
         (SELECT COUNT(DISTINCT product_id) FROM product_attribute_values WHERE attribute_value_id = ANY($1))::int AS products,
         (SELECT COUNT(DISTINCT variant_id) FROM variant_attribute_values WHERE attribute_value_id = ANY($1))::int AS variants`,
      [valueIds],
    )) as AttributeUsage[];
    return row;
  }

  // ───────────────────────── Helpers ─────────────────────────

  private async getAttribute(id: number): Promise<Attribute> {
    const attribute = await this.attributeRepository.findOne({ where: { id } });
    if (!attribute) throw new NotFoundException('Attribute not found');
    return attribute;
  }

  private assertPolicy(
    isVariant: boolean,
    policy: AttributeDeletePolicyEnum,
  ): void {
    if (isVariant && policy === AttributeDeletePolicyEnum.DETACH) {
      throw new BadRequestException(
        'Variant (stock) attributes must use the "restrict" delete policy',
      );
    }
  }

  private assertDeletable(
    attribute: Attribute,
    usage: AttributeUsage,
    label: string,
  ): void {
    if (!usage.products && !usage.variants) return;
    if (
      attribute.isVariant ||
      attribute.deletePolicy === AttributeDeletePolicyEnum.RESTRICT
    ) {
      throw new ConflictException(
        `Cannot delete ${label}: used by ${usage.products} product(s) and ${usage.variants} variant(s). Set it Inactive instead.`,
      );
    }
  }

  private async assertAttributeUnique(
    name: string,
    slug: string,
    excludeId?: number,
  ) {
    const existing = await this.attributeRepository.findOne({
      where: [
        { name, ...(excludeId ? { id: Not(excludeId) } : {}) },
        { slug, ...(excludeId ? { id: Not(excludeId) } : {}) },
      ],
    });
    if (existing)
      throw new ConflictException(
        'An attribute with this name or slug already exists',
      );
  }

  private async assertValueUnique(
    attributeId: number,
    value: string,
    excludeId?: number,
  ) {
    const existing = await this.valueRepository.findOne({
      where: { attributeId, value },
    });
    if (existing && existing.id !== excludeId) {
      throw new ConflictException(
        `Value "${value}" already exists for this attribute`,
      );
    }
  }
}
