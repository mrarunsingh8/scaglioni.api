import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Brackets,
  DataSource,
  In,
  Not,
  Repository,
  SelectQueryBuilder,
} from 'typeorm';
import { Product } from './entities/product.entity.js';
import { ProductVariant } from './entities/product-variant.entity.js';
import { Group } from '../modules/group/entities/group.entity.js';
import { AttributeValue } from '../attributes/entities/attribute-value.entity.js';
import { CreateProductDto } from './dto/create-product.dto.js';
import { UpdateProductDto } from './dto/update-product.dto.js';
import { QueryProductDto } from './dto/query-product.dto.js';
import { CreateVariantDto } from './dto/create-variant.dto.js';
import { UpdateVariantDto } from './dto/update-variant.dto.js';
import { GenerateVariantsDto } from './dto/generate-variants.dto.js';
import { ProductSortEnum } from './enums/product.enums.js';
import { slugify } from '../common/utils/slugify.js';

export interface PaginatedProducts {
  data: Product[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

const PRODUCT_RELATIONS = {
  group: true,
  attributeValues: { attribute: true },
  variants: { attributeValues: { attribute: true } },
} as const;

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductVariant)
    private readonly variantRepository: Repository<ProductVariant>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(AttributeValue)
    private readonly valueRepository: Repository<AttributeValue>,
    private readonly dataSource: DataSource,
  ) {}

  // ───────────────────────── Products ─────────────────────────

  async create(dto: CreateProductDto): Promise<Product> {
    const { groupId, attributeValueIds, slug, ...fields } = dto;

    const finalSlug =
      slug ??
      slugify(fields.season, fields.title, fields.articleNum, fields.gender);
    await this.assertSlugAvailable(finalSlug);

    const product = this.productRepository.create({
      ...fields,
      slug: finalSlug,
      group: groupId ? await this.getGroup(groupId) : null,
      attributeValues: attributeValueIds
        ? await this.getDescriptiveValues(attributeValueIds)
        : [],
    });

    const saved = await this.productRepository.save(product);
    return this.findOne(saved.id);
  }

  async findAll(query: QueryProductDto): Promise<PaginatedProducts> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 24;

    const qb = this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.group', 'group')
      .leftJoinAndSelect('product.attributeValues', 'pav')
      .leftJoinAndSelect('pav.attribute', 'pavAttr')
      .leftJoinAndSelect('product.variants', 'variant')
      .leftJoinAndSelect('variant.attributeValues', 'vav')
      .leftJoinAndSelect('vav.attribute', 'vavAttr');

    if (query.search) {
      const term = `%${query.search.trim()}%`;
      qb.andWhere(
        new Brackets((w) => {
          w.where('product.title ILIKE :term', { term })
            .orWhere('product.articleNum ILIKE :term', { term })
            .orWhere('product.description ILIKE :term', { term });
        }),
      );
    }
    if (query.gender)
      qb.andWhere('product.gender = :gender', { gender: query.gender });
    if (query.season)
      qb.andWhere('product.season = :season', { season: query.season });
    if (query.year) qb.andWhere('product.year = :year', { year: query.year });
    if (query.type)
      qb.andWhere('product.type ILIKE :type', { type: query.type });
    if (query.availability)
      qb.andWhere('product.availability = :availability', {
        availability: query.availability,
      });
    if (query.groupId)
      qb.andWhere('group.id = :groupId', { groupId: query.groupId });
    if (query.isFeatured !== undefined)
      qb.andWhere('product.isFeatured = :isFeatured', {
        isFeatured: query.isFeatured,
      });
    if (query.isNewArrival !== undefined)
      qb.andWhere('product.isNewArrival = :isNewArrival', {
        isNewArrival: query.isNewArrival,
      });
    if (query.status)
      qb.andWhere('product.status = :status', { status: query.status });

    const inStock = query.inStock === true;
    query.attributes?.split(',').forEach((pair, i) => {
      const [attrSlug, value] = pair.split(':').map((x) => x.trim());
      this.whereHasValue(
        qb,
        `a${i}`,
        'a.slug = :{k}Slug AND av.value ILIKE :{k}Val',
        inStock,
        {
          Slug: attrSlug,
          Val: value,
        },
      );
    });
    query.attributeValueIds?.forEach((id, i) => {
      this.whereHasValue(qb, `v${i}`, 'av.id = :{k}Id', inStock, { Id: id });
    });
    if (inStock) {
      qb.andWhere(
        'EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = product.id AND pv.stock > 0)',
      );
    }

    switch (query.sort) {
      case ProductSortEnum.NEWEST:
        qb.orderBy('product.createdAt', 'DESC');
        break;
      case ProductSortEnum.TITLE_ASC:
        qb.orderBy('product.title', 'ASC');
        break;
      case ProductSortEnum.TITLE_DESC:
        qb.orderBy('product.title', 'DESC');
        break;
      case ProductSortEnum.ARTICLE:
        qb.orderBy('product.articleNum', 'ASC');
        break;
      default:
        qb.orderBy('product.isFeatured', 'DESC').addOrderBy(
          'product.createdAt',
          'DESC',
        );
    }
    qb.addOrderBy('product.id', 'DESC').addOrderBy('variant.id', 'ASC');

    const [data, total] = await qb
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: PRODUCT_RELATIONS,
      order: { variants: { id: 'ASC' } },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  async findBySlug(slug: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { slug },
      relations: PRODUCT_RELATIONS,
      order: { variants: { id: 'ASC' } },
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  /** Products with the same title (other articles) or the same sole group */
  async findRelated(id: number, limit = 8): Promise<Product[]> {
    const product = await this.getProduct(id, true);
    const related = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.group', 'group')
      .where('product.id != :id', { id })
      .andWhere('product.gender = :gender', { gender: product.gender })
      .andWhere(
        new Brackets((w) => {
          w.where('product.title = :title', { title: product.title });
          if (product.group)
            w.orWhere('group.id = :groupId', { groupId: product.group.id });
        }),
      )
      .orderBy('product.createdAt', 'DESC')
      .take(limit * 2)
      .getMany();

    return related
      .sort(
        (a, b) =>
          Number(b.title === product.title) - Number(a.title === product.title),
      )
      .slice(0, limit);
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    const product = await this.getProduct(id, true);
    const { groupId, attributeValueIds, slug, ...fields } = dto;

    if (slug && slug !== product.slug) {
      await this.assertSlugAvailable(slug);
      product.slug = slug;
    }
    if (groupId !== undefined)
      product.group = groupId ? await this.getGroup(groupId) : null;
    if (attributeValueIds !== undefined) {
      product.attributeValues =
        await this.getDescriptiveValues(attributeValueIds);
    }

    Object.assign(product, fields);
    await this.productRepository.save(product);
    return this.findOne(id);
  }

  async remove(id: number): Promise<{ message: string }> {
    const product = await this.getProduct(id);
    await this.productRepository.remove(product); // variants cascade
    return { message: 'Product deleted successfully' };
  }

  // ───────────────────────── Variants ─────────────────────────

  async findVariants(productId: number): Promise<ProductVariant[]> {
    await this.getProduct(productId);
    return this.variantRepository.find({
      where: { productId },
      relations: { attributeValues: { attribute: true } },
      order: { id: 'ASC' },
    });
  }

  async createVariant(
    productId: number,
    dto: CreateVariantDto,
  ): Promise<ProductVariant> {
    const product = await this.getProduct(productId);
    const values = await this.getVariantValues(dto.attributeValueIds);
    await this.assertSameAttributeSet(productId, values);

    const combinationKey = this.combinationKey(values);
    if (
      await this.variantRepository.exists({
        where: { productId, combinationKey },
      })
    ) {
      throw new ConflictException(
        `Variant ${this.label(values)} already exists for this product`,
      );
    }

    const sku = dto.sku ?? this.buildSku(product, values);
    await this.assertSkuAvailable(sku);

    const { attributeValueIds: _ids, ...fields } = dto;
    const variant = await this.variantRepository.save(
      this.variantRepository.create({
        ...fields,
        sku,
        productId,
        combinationKey,
        attributeValues: values,
      }),
    );
    return this.getVariant(variant.id);
  }

  /** Creates every combination of the given values (e.g. 2 colours × 3 sizes = 6) */
  async generateVariants(
    productId: number,
    dto: GenerateVariantsDto,
  ): Promise<{ created: number; skipped: number; variants: ProductVariant[] }> {
    const product = await this.getProduct(productId);
    const values = await this.getVariantValues(dto.attributeValueIds, true);

    // Group by attribute → cartesian product
    const groups = new Map<number, AttributeValue[]>();
    values.forEach((v) =>
      groups.set(v.attributeId, [...(groups.get(v.attributeId) ?? []), v]),
    );
    const combos = [...groups.values()].reduce<AttributeValue[][]>(
      (acc, group) => acc.flatMap((combo) => group.map((v) => [...combo, v])),
      [[]],
    );
    await this.assertSameAttributeSet(productId, combos[0]);

    const existingKeys = new Set(
      (
        await this.variantRepository.find({
          where: { productId },
          select: { id: true, combinationKey: true },
        })
      ).map((v) => v.combinationKey),
    );

    const toCreate = combos
      .filter((combo) => !existingKeys.has(this.combinationKey(combo)))
      .map((combo) =>
        this.variantRepository.create({
          productId,
          sku: this.buildSku(product, combo),
          stock: dto.stock ?? 0,
          combinationKey: this.combinationKey(combo),
          attributeValues: combo,
        }),
      );

    const skus = toCreate.map((v) => v.sku);
    const taken = await this.variantRepository.find({
      where: { sku: In(skus) },
      select: { sku: true },
    });
    if (taken.length) {
      throw new ConflictException(
        `SKU(s) already in use: ${taken.map((t) => t.sku).join(', ')}`,
      );
    }

    await this.dataSource.transaction((manager) =>
      manager.save(ProductVariant, toCreate),
    );
    return {
      created: toCreate.length,
      skipped: combos.length - toCreate.length,
      variants: await this.findVariants(productId),
    };
  }

  async updateVariant(
    variantId: number,
    dto: UpdateVariantDto,
  ): Promise<ProductVariant> {
    const variant = await this.getVariant(variantId);
    if (dto.sku && dto.sku !== variant.sku)
      await this.assertSkuAvailable(dto.sku, variantId);
    Object.assign(variant, dto);
    await this.variantRepository.save(variant);
    return this.getVariant(variantId);
  }

  async removeVariant(variantId: number): Promise<{ message: string }> {
    const variant = await this.getVariant(variantId);
    await this.variantRepository.remove(variant);
    return { message: 'Variant deleted successfully' };
  }

  // ───────────────────────── Helpers ─────────────────────────

  private async getProduct(
    id: number,
    withRelations = false,
  ): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: withRelations ? { group: true, attributeValues: true } : {},
    });
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  private async getVariant(id: number): Promise<ProductVariant> {
    const variant = await this.variantRepository.findOne({
      where: { id },
      relations: { attributeValues: { attribute: true } },
    });
    if (!variant) throw new NotFoundException('Variant not found');
    return variant;
  }

  private async getGroup(id: number): Promise<Group> {
    const group = await this.groupRepository.findOne({ where: { id } });
    if (!group) throw new NotFoundException(`Group ${id} not found`);
    return group;
  }

  private async getValues(ids: number[]): Promise<AttributeValue[]> {
    if (!ids.length) return [];
    const values = await this.valueRepository.find({
      where: { id: In(ids) },
      relations: { attribute: true },
    });
    if (values.length !== ids.length) {
      const found = new Set(values.map((v) => v.id));
      throw new NotFoundException(
        `Attribute value(s) not found: ${ids.filter((i) => !found.has(i)).join(', ')}`,
      );
    }
    return values;
  }

  /** Values mapped directly to a product must belong to non-stock attributes */
  private async getDescriptiveValues(ids: number[]): Promise<AttributeValue[]> {
    const values = await this.getValues(ids);
    const variantOnes = values.filter((v) => v.attribute.isVariant);
    if (variantOnes.length) {
      throw new BadRequestException(
        `${this.label(variantOnes)} belong to stock attributes; add them as variants instead (POST /products/:id/variants)`,
      );
    }
    return values;
  }

  /**
   * Values for variants must belong to stock attributes.
   * allowMany=false → exactly one value per attribute (single variant).
   */
  private async getVariantValues(
    ids: number[],
    allowMany = false,
  ): Promise<AttributeValue[]> {
    const values = await this.getValues(ids);
    const nonVariant = values.filter((v) => !v.attribute.isVariant);
    if (nonVariant.length) {
      throw new BadRequestException(
        `${this.label(nonVariant)} are not stock attributes; map them on the product via attributeValueIds`,
      );
    }
    if (!allowMany) {
      const attrIds = values.map((v) => v.attributeId);
      if (new Set(attrIds).size !== attrIds.length) {
        throw new BadRequestException(
          'A variant can have only one value per attribute',
        );
      }
    }
    return values.sort(
      (a, b) =>
        a.attribute.sortOrder - b.attribute.sortOrder ||
        a.attributeId - b.attributeId,
    );
  }

  /** All variants of a product must use the same attributes (e.g. always Color + Size) */
  private async assertSameAttributeSet(
    productId: number,
    values: AttributeValue[],
  ): Promise<void> {
    const existing = await this.variantRepository.findOne({
      where: { productId },
      relations: { attributeValues: { attribute: true } },
    });
    if (!existing) return;
    const key = (vals: AttributeValue[]) =>
      [...new Set(vals.map((v) => v.attributeId))].sort().join(',');
    if (key(existing.attributeValues) !== key(values)) {
      const names = [
        ...new Set(existing.attributeValues.map((v) => v.attribute.name)),
      ].join(' + ');
      throw new BadRequestException(
        `Variants of this product must use exactly: ${names}`,
      );
    }
  }

  private whereHasValue(
    qb: SelectQueryBuilder<Product>,
    k: string,
    condition: string,
    inStock: boolean,
    params: Record<string, unknown>,
  ): void {
    const cond = condition.replaceAll('{k}', k);
    qb.andWhere(
      `EXISTS (
        SELECT 1 FROM attribute_values av JOIN attributes a ON a.id = av.attribute_id
        WHERE ${cond} AND (
          EXISTS (SELECT 1 FROM product_attribute_values x
                  WHERE x.product_id = product.id AND x.attribute_value_id = av.id)
          OR EXISTS (SELECT 1 FROM variant_attribute_values y
                     JOIN product_variants pv ON pv.id = y.variant_id
                     WHERE pv.product_id = product.id AND y.attribute_value_id = av.id
                     ${inStock ? 'AND pv.stock > 0' : ''})
        ))`,
      Object.fromEntries(
        Object.entries(params).map(([p, v]) => [`${k}${p}`, v]),
      ),
    );
  }

  private combinationKey(values: AttributeValue[]): string {
    return values
      .map((v) => v.id)
      .sort((a, b) => a - b)
      .join('-');
  }

  private buildSku(product: Product, values: AttributeValue[]): string {
    return slugify(product.slug, ...values.map((v) => v.value))
      .toUpperCase()
      .slice(0, 150);
  }

  private label(values: AttributeValue[]): string {
    return values.map((v) => `${v.attribute.name}: ${v.value}`).join(', ');
  }

  private async assertSlugAvailable(slug: string): Promise<void> {
    if (await this.productRepository.exists({ where: { slug } })) {
      throw new ConflictException(`Product with slug "${slug}" already exists`);
    }
  }

  private async assertSkuAvailable(
    sku: string,
    excludeId?: number,
  ): Promise<void> {
    const where = excludeId ? { sku, id: Not(excludeId) } : { sku };
    if (await this.variantRepository.exists({ where })) {
      throw new ConflictException(`SKU "${sku}" is already in use`);
    }
  }
}
