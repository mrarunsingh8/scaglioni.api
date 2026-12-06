import { ConflictException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { Color } from '../colors/entities/color.entity.js';
import type { ProductColor } from './entities/product-color.entity.js';
import type { Product } from './entities/product.entity.js';
import { ProductColorsService } from './product-colors.service.js';

describe('ProductColorsService', () => {
  const products = { exists: vi.fn() };
  const productColors = {
    find: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn((v: unknown) => v),
    save: vi.fn(async (v: object) => ({ id: 1, ...v })),
    remove: vi.fn(),
  };
  const colors = { findOne: vi.fn() };
  const service = new ProductColorsService(
    products as unknown as Repository<Product>,
    productColors as unknown as Repository<ProductColor>,
    colors as unknown as Repository<Color>,
  );

  beforeEach(() => {
    vi.clearAllMocks();
    products.exists.mockResolvedValue(true);
  });

  it('adds a color at the end of the list', async () => {
    colors.findOne.mockResolvedValue({ id: 2, name: 'Red' });
    productColors.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ sortOrder: 1 });
    const result = await service.add(1, { colorId: 2 });
    expect(result).toMatchObject({ colorId: 2, sortOrder: 2 });
  });

  it('rejects a color already on the product', async () => {
    colors.findOne.mockResolvedValue({ id: 2 });
    productColors.findOne.mockResolvedValue({ id: 5 });
    await expect(service.add(1, { colorId: 2 })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('404s when removing an unassigned color', async () => {
    productColors.findOne.mockResolvedValue(null);
    await expect(service.remove(1, 2)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
