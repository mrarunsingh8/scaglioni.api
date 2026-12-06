import { ValidationPipe } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto.js';
import { ProductsController } from './products.controller.js';
import type { ProductsService } from './products.service.js';

describe('ProductsController', () => {
  const service = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
  const controller = new ProductsController(
    service as unknown as ProductsService,
  );
  const pipe = new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  });

  it('delegates create to the service', async () => {
    service.create.mockResolvedValue({ id: 1 });
    await expect(controller.create({} as CreateProductDto)).resolves.toEqual({
      id: 1,
    });
  });

  it('rejects an invalid gender and missing fields', async () => {
    await expect(
      pipe.transform(
        { articleCode: 'X', name: 'Y', groupId: 1, gender: 'Robot' },
        { type: 'body', metatype: CreateProductDto },
      ),
    ).rejects.toBeDefined();
    await expect(
      pipe.transform({}, { type: 'body', metatype: CreateProductDto }),
    ).rejects.toBeDefined();
  });

  it('rejects malformed specifications', async () => {
    await expect(
      pipe.transform(
        {
          articleCode: 'X',
          name: 'Y',
          groupId: 1,
          gender: 'Men',
          specifications: [{ label: '' }],
        },
        { type: 'body', metatype: CreateProductDto },
      ),
    ).rejects.toBeDefined();
  });
});
