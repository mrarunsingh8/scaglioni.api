import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import {
  type FindOptionsWhere,
  ILike,
  In,
  Not,
  type ObjectLiteral,
  Repository,
} from 'typeorm';
import { Group } from '../group/entities/group.entity.js';
import { Material } from '../materials/entities/material.entity.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { ListProductsQueryDto } from './dto/list-products-query.dto.js';
import type { UpdateProductDto } from './dto/update-product.dto.js';
import { Product } from './entities/product.entity.js';

export interface PaginatedProducts {
  data: Product[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

const PRODUCT_RELATIONS = {
  group: true,
  colors: true,
  sizes: true,
  materials: true,
  images: true,
} as const;

const PRODUCT_RELATION_ORDER = {
  images: { sortOrder: 'ASC' },
  colors: { sortOrder: 'ASC' },
} as const;

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(Material)
    private readonly materialRepository: Repository<Material>,
  ) {}

  async create(dto: CreateProductDto): Promise<Product> {
    const articleCode = dto.articleCode.trim();
    await this.assertArticleCodeAvailable(articleCode);

    const product = this.productRepository.create({
      articleCode,
      name: dto.name.trim(),
      description: dto.description ?? null,
      gender: dto.gender,
      specifications: dto.specifications ?? [],
      visibility: dto.visibility,
      publicationStatus: dto.publicationStatus,
      group: await this.resolveGroup(dto.groupId),
      materials: await this.resolveMany(
        this.materialRepository,
        dto.materialIds,
        'material',
      ),
    });

    const saved = await this.productRepository.save(product);
    return this.findOne(saved.id);
  }

  async findAll(query: ListProductsQueryDto): Promise<PaginatedProducts> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 25;

    const base: FindOptionsWhere<Product> = {};
    if (query.groupId) base.group = { id: query.groupId };
    if (query.gender) base.gender = query.gender;
    if (query.visibility) base.visibility = query.visibility;
    if (query.publicationStatus)
      base.publicationStatus = query.publicationStatus;

    const search = query.search?.trim();
    const where: FindOptionsWhere<Product>[] = search
      ? [
          { ...base, name: ILike(`%${search}%`) },
          { ...base, articleCode: ILike(`%${search}%`) },
        ]
      : [base];

    const [data, total] = await this.productRepository.findAndCount({
      where,
      relations: PRODUCT_RELATIONS,
      order: { createdAt: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });

    return {
      data,
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: number): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: PRODUCT_RELATIONS,
      order: PRODUCT_RELATION_ORDER,
    });
    if (!product) {
      throw new NotFoundException(`Product with id ${id} not found`);
    }
    return product;
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);

    if (dto.articleCode !== undefined) {
      const articleCode = dto.articleCode.trim();
      if (articleCode !== product.articleCode) {
        await this.assertArticleCodeAvailable(articleCode, id);
      }
      product.articleCode = articleCode;
    }
    if (dto.name !== undefined) product.name = dto.name.trim();
    if (dto.description !== undefined) product.description = dto.description;
    if (dto.gender !== undefined) product.gender = dto.gender;
    if (dto.specifications !== undefined)
      product.specifications = dto.specifications;
    if (dto.visibility !== undefined) product.visibility = dto.visibility;
    if (dto.publicationStatus !== undefined)
      product.publicationStatus = dto.publicationStatus;
    if (dto.groupId !== undefined)
      product.group = await this.resolveGroup(dto.groupId);
    if (dto.materialIds !== undefined)
      product.materials = await this.resolveMany(
        this.materialRepository,
        dto.materialIds,
        'material',
      );

    await this.productRepository.save(product);
    return this.findOne(id);
  }

  async remove(id: number): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
  }

  private async assertArticleCodeAvailable(
    articleCode: string,
    excludeId?: number,
  ): Promise<void> {
    const existing = await this.productRepository.findOne({
      where: {
        articleCode: ILike(articleCode),
        ...(excludeId ? { id: Not(excludeId) } : {}),
      },
    });
    if (existing) {
      throw new ConflictException(
        `Product with article code ${articleCode} already exists`,
      );
    }
  }

  private async resolveGroup(groupId: number): Promise<Group> {
    const group = await this.groupRepository.findOne({
      where: { id: groupId },
    });
    if (!group) {
      throw new BadRequestException(`Group with id ${groupId} not found`);
    }
    return group;
  }

  private async resolveMany<T extends ObjectLiteral & { id: number }>(
    repository: Repository<T>,
    ids: number[] | undefined,
    label: string,
  ): Promise<T[]> {
    if (!ids || ids.length === 0) return [];
    const found = await repository.findBy({
      id: In(ids),
    } as FindOptionsWhere<T>);
    const foundIds = new Set(found.map((item) => item.id));
    const missing = ids.filter((id) => !foundIds.has(id));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Unknown ${label} id(s): ${missing.join(', ')}`,
      );
    }
    return found;
  }
}
