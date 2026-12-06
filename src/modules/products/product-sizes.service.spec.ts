import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { Size } from '../sizes/entities/size.entity.js';
import type { ProductSize } from './entities/product-size.entity.js';
import type { Product } from './entities/product.entity.js';
import { ProductSizesService } from './product-sizes.service.js';

describe('ProductSizesService', () => {
  const products = { exists: vi.fn() };
  const productSizes = {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn((v: unknown) => v),
    save: vi.fn(async (v: object) => ({ id: 1, ...v })),
    remove: vi.fn(),
  };
  const sizes = { findOne: vi.fn() };
  const service = new ProductSizesService(
    products as unknown as Repository<Product>,
    productSizes as unknown as Repository<ProductSize>,
    sizes as unknown as Repository<Size>,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    products.exists.mockResolvedValue(true);
  });

  it('adds a size with stock', async () => {
    sizes.findOne.mockResolvedValue({ id: 3, name: '42' });
    productSizes.findOne.mockResolvedValue(null);
    const result = await service.add(1, { sizeId: 3, stock: 12 });
    expect(result).toMatchObject({ productId: 1, sizeId: 3, stock: 12 });
  });

  it('rejects an unknown size', async () => {
    sizes.findOne.mockResolvedValue(null);
    await expect(service.add(1, { sizeId: 3 })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a duplicate size', async () => {
    sizes.findOne.mockResolvedValue({ id: 3 });
    productSizes.findOne.mockResolvedValue({ id: 1 });
    await expect(service.add(1, { sizeId: 3 })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('updates stock', async () => {
    productSizes.findOne.mockResolvedValue({ id: 1, stock: 0 });
    const result = await service.updateStock(1, 3, { stock: 40 });
    expect(result.stock).toBe(40);
  });

  it('404s when the size is not on the product', async () => {
    productSizes.findOne.mockResolvedValue(null);
    await expect(service.remove(1, 3)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
