import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Size } from '../sizes/entities/size.entity.js';
import type {
  AddProductSizeDto,
  UpdateProductSizeStockDto,
} from './dto/product-size.dto.js';
import { ProductSize } from './entities/product-size.entity.js';
import { Product } from './entities/product.entity.js';

@Injectable()
export class ProductSizesService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(ProductSize)
    private readonly productSizeRepository: Repository<ProductSize>,
    @InjectRepository(Size)
    private readonly sizeRepository: Repository<Size>,
  ) {}

  async findAll(productId: number): Promise<ProductSize[]> {
    await this.assertProduct(productId);
    return this.productSizeRepository.find({
      where: { productId },
      order: { sizeId: 'ASC' },
    });
  }

  async add(productId: number, dto: AddProductSizeDto): Promise<ProductSize> {
    await this.assertProduct(productId);

    const size = await this.sizeRepository.findOne({
      where: { id: dto.sizeId },
    });
    if (!size) {
      throw new BadRequestException(`Size with id ${dto.sizeId} not found`);
    }

    const existing = await this.productSizeRepository.findOne({
      where: { productId, sizeId: dto.sizeId },
    });
    if (existing) {
      throw new ConflictException('Size is already assigned to this product');
    }

    const saved = await this.productSizeRepository.save(
      this.productSizeRepository.create({
        productId,
        sizeId: dto.sizeId,
        stock: dto.stock ?? 0,
      }),
    );
    saved.size = size;
    return saved;
  }

  async updateStock(
    productId: number,
    sizeId: number,
    dto: UpdateProductSizeStockDto,
  ): Promise<ProductSize> {
    const productSize = await this.findProductSize(productId, sizeId);
    productSize.stock = dto.stock;
    return this.productSizeRepository.save(productSize);
  }

  async remove(productId: number, sizeId: number): Promise<void> {
    const productSize = await this.findProductSize(productId, sizeId);
    await this.productSizeRepository.remove(productSize);
  }

  private async findProductSize(
    productId: number,
    sizeId: number,
  ): Promise<ProductSize> {
    const productSize = await this.productSizeRepository.findOne({
      where: { productId, sizeId },
    });
    if (!productSize) {
      throw new NotFoundException(
        `Size ${sizeId} is not assigned to product ${productId}`,
      );
    }
    return productSize;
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
