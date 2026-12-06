import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Color } from '../colors/entities/color.entity.js';
import type { AddProductColorDto } from './dto/product-color.dto.js';
import { ProductColor } from './entities/product-color.entity.js';
import { Product } from './entities/product.entity.js';

@Injectable()
export class ProductColorsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductColor)
    private readonly productColorRepository: Repository<ProductColor>,
    @InjectRepository(Color)
    private readonly colorRepository: Repository<Color>,
  ) {}

  async findAll(productId: number): Promise<ProductColor[]> {
    await this.assertProduct(productId);
    return this.productColorRepository.find({
      where: { productId },
      order: { sortOrder: 'ASC', id: 'ASC' },
    });
  }

  async add(productId: number, dto: AddProductColorDto): Promise<ProductColor> {
    await this.assertProduct(productId);

    const color = await this.colorRepository.findOne({
      where: { id: dto.colorId },
    });
    if (!color) {
      throw new BadRequestException(`Color with id ${dto.colorId} not found`);
    }

    const existing = await this.productColorRepository.findOne({
      where: { productId, colorId: dto.colorId },
    });
    if (existing) {
      throw new ConflictException('Color is already assigned to this product');
    }

    const last = await this.productColorRepository.findOne({
      where: { productId },
      order: { sortOrder: 'DESC' },
    });

    const saved = await this.productColorRepository.save(
      this.productColorRepository.create({
        productId,
        colorId: dto.colorId,
        sortOrder: last ? last.sortOrder + 1 : 0,
      }),
    );
    saved.color = color;
    return saved;
  }

  async remove(productId: number, colorId: number): Promise<void> {
    const productColor = await this.productColorRepository.findOne({
      where: { productId, colorId },
    });
    if (!productColor) {
      throw new NotFoundException(
        `Color ${colorId} is not assigned to product ${productId}`,
      );
    }
    await this.productColorRepository.remove(productColor);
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
