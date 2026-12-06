import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { Repository } from 'typeorm';
import type { ProductImage } from './entities/product-image.entity.js';
import type { Product } from './entities/product.entity.js';
import { ProductImagesService } from './product-images.service.js';

describe('ProductImagesService', () => {
  let products: { exists: ReturnType<typeof vi.fn> };
  let images: Record<string, ReturnType<typeof vi.fn>> & {
    manager?: unknown;
  };
  let service: ProductImagesService;

  beforeEach(() => {
    products = { exists: vi.fn().mockResolvedValue(true) };
    images = {
      find: vi.fn(),
      findOne: vi.fn(),
      count: vi.fn(),
      create: vi.fn((v: unknown) => v),
      save: vi.fn(async (v: object) => ({ id: 10, ...v })),
      update: vi.fn(),
      remove: vi.fn(),
    };
    images.manager = {
      transaction: vi.fn(async (cb: (m: unknown) => unknown) =>
        cb({ getRepository: () => images }),
      ),
    };
    service = new ProductImagesService(
      products as unknown as Repository<Product>,
      images as unknown as Repository<ProductImage>,
    );
  });

  it('makes the first image featured and appends sort order', async () => {
    images.count.mockResolvedValue(0);
    images.findOne.mockResolvedValue(null);
    const result = await service.create(1, { url: 'https://x.test/a.jpg' });
    expect(result).toMatchObject({ isFeatured: true, sortOrder: 0 });
    expect(images.update).toHaveBeenCalledWith(
      { productId: 1, isFeatured: true },
      { isFeatured: false },
    );
  });

  it('appends after the last image without stealing featured', async () => {
    images.count.mockResolvedValue(2);
    images.findOne.mockResolvedValue({ sortOrder: 4 });
    const result = await service.create(1, { url: 'https://x.test/b.jpg' });
    expect(result).toMatchObject({ isFeatured: false, sortOrder: 5 });
    expect(images.update).not.toHaveBeenCalled();
  });

  it('404s when the product is missing', async () => {
    products.exists.mockResolvedValue(false);
    await expect(service.findAll(9)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a sort list that does not match the product images', async () => {
    images.find.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    await expect(service.sort(1, { imageIds: [1] })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('writes the new sort order', async () => {
    images.find.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    await service.sort(1, { imageIds: [2, 1] });
    expect(images.update).toHaveBeenCalledWith(
      { id: 2, productId: 1 },
      { sortOrder: 0 },
    );
    expect(images.update).toHaveBeenCalledWith(
      { id: 1, productId: 1 },
      { sortOrder: 1 },
    );
  });

  it('promotes the next image when the featured one is removed', async () => {
    images.findOne
      .mockResolvedValueOnce({ id: 1, productId: 1, isFeatured: true })
      .mockResolvedValueOnce({ id: 2 });
    await service.remove(1, 1);
    expect(images.update).toHaveBeenCalledWith(2, { isFeatured: true });
  });
});
