import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { type EntityManager, Not, Repository } from 'typeorm';
import type {
  CreateProductImageDto,
  SortProductImagesDto,
  UpdateProductImageDto,
} from './dto/product-image.dto.js';
import { ProductImage } from './entities/product-image.entity.js';
import { Product } from './entities/product.entity.js';

@Injectable()
export class ProductImagesService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductImage)
    private readonly imageRepository: Repository<ProductImage>,
  ) {}

  async findAll(productId: number): Promise<ProductImage[]> {
    await this.assertProduct(productId);
    return this.imageRepository.find({
      where: { productId },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  async create(
    productId: number,
    dto: CreateProductImageDto,
  ): Promise<ProductImage> {
    await this.assertProduct(productId);

    return this.imageRepository.manager.transaction(async (manager) => {
      const repo = manager.getRepository(ProductImage);
      const count = await repo.count({ where: { productId } });
      const last = await repo.findOne({
        where: { productId },
        order: { sortOrder: 'DESC' },
      });
      const isFeatured = dto.isFeatured === true || count === 0;

      if (isFeatured) await this.clearFeatured(manager, productId);

      return repo.save(
        repo.create({
          productId,
          url: dto.url.trim(),
          altText: dto.altText ?? null,
          sortOrder: last ? last.sortOrder + 1 : 0,
          isFeatured,
        }),
      );
    });
  }

  async update(
    productId: number,
    imageId: number,
    dto: UpdateProductImageDto,
  ): Promise<ProductImage> {
    const image = await this.findImage(productId, imageId);
    if (dto.url !== undefined) image.url = dto.url.trim();
    if (dto.altText !== undefined) image.altText = dto.altText;
    return this.imageRepository.save(image);
  }

  async remove(productId: number, imageId: number): Promise<void> {
    const image = await this.findImage(productId, imageId);

    await this.imageRepository.manager.transaction(async (manager) => {
      const repo = manager.getRepository(ProductImage);
      await repo.remove(image);

      if (image.isFeatured) {
        const next = await repo.findOne({
          where: { productId },
          order: { sortOrder: 'ASC', id: 'ASC' },
        });
        if (next) await repo.update(next.id, { isFeatured: true });
      }
    });
  }

  async sort(
    productId: number,
    dto: SortProductImagesDto,
  ): Promise<ProductImage[]> {
    await this.assertProduct(productId);
    const images = await this.imageRepository.find({ where: { productId } });
    const existing = new Set(images.map((image) => image.id));

    if (
      dto.imageIds.length !== existing.size ||
      dto.imageIds.some((id) => !existing.has(id))
    ) {
      throw new BadRequestException(
        'imageIds must list every image of this product exactly once',
      );
    }

    await this.imageRepository.manager.transaction(async (manager) => {
      const repo = manager.getRepository(ProductImage);
      for (const [index, id] of dto.imageIds.entries()) {
        await repo.update({ id, productId }, { sortOrder: index });
      }
    });

    return this.findAll(productId);
  }

  async setFeatured(productId: number, imageId: number): Promise<ProductImage> {
    const image = await this.findImage(productId, imageId);

    await this.imageRepository.manager.transaction(async (manager) => {
      await this.clearFeatured(manager, productId, imageId);
      await manager
        .getRepository(ProductImage)
        .update(image.id, { isFeatured: true });
    });

    return this.findImage(productId, imageId);
  }

  private async clearFeatured(
    manager: EntityManager,
    productId: number,
    exceptId?: number,
  ): Promise<void> {
    await manager.getRepository(ProductImage).update(
      {
        productId,
        isFeatured: true,
        ...(exceptId ? { id: Not(exceptId) } : {}),
      },
      { isFeatured: false },
    );
  }

  private async findImage(
    productId: number,
    imageId: number,
  ): Promise<ProductImage> {
    const image = await this.imageRepository.findOne({
      where: { id: imageId, productId },
    });
    if (!image) {
      throw new NotFoundException(
        `Image with id ${imageId} not found for product ${productId}`,
      );
    }
    return image;
  }

  private async assertProduct(productId: number): Promise<void> {
    const exists = await this.productRepository.exists({
      where: { id: productId },
    });
    if (!exists) {
      throw new NotFoundException(`Product with id ${productId} not found`);
    }
  }
}
