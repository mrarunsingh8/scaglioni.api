import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import type { Repository } from 'typeorm';
import { GenderEnum } from '../../common/enums/GenderEnum.js';
import type { Group } from '../group/entities/group.entity.js';
import type { Material } from '../materials/entities/material.entity.js';
import type { CreateProductDto } from './dto/create-product.dto.js';
import type { Product } from './entities/product.entity.js';
import { ProductsService } from './products.service.js';

type RepoMock = {
  findOne: ReturnType<typeof vi.fn>;
  findBy: ReturnType<typeof vi.fn>;
  findAndCount: ReturnType<typeof vi.fn>;
  create: ReturnType<typeof vi.fn>;
  save: ReturnType<typeof vi.fn>;
  remove: ReturnType<typeof vi.fn>;
};

const makeRepo = (): RepoMock => ({
  findOne: vi.fn(),
  findBy: vi.fn(),
  findAndCount: vi.fn(),
  create: vi.fn((v: unknown) => v),
  save: vi.fn(async (v: object) => ({ id: 1, ...v })),
  remove: vi.fn(),
});

const dto: CreateProductDto = {
  articleCode: 'SC-1024',
  name: 'Milano Oxford',
  groupId: 1,
  gender: GenderEnum.MEN,
  materialIds: [3],
  specifications: [{ label: 'Sole', value: 'Leather' }],
};

describe('ProductsService', () => {
  let products: RepoMock;
  let groups: RepoMock;
  let materials: RepoMock;
  let service: ProductsService;

  beforeEach(() => {
    products = makeRepo();
    groups = makeRepo();
    materials = makeRepo();
    service = new ProductsService(
      products as unknown as Repository<Product>,
      groups as unknown as Repository<Group>,
      materials as unknown as Repository<Material>,
    );
  });

  it('creates a product with its relations', async () => {
    products.findOne
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 1, articleCode: 'SC-1024' });
    groups.findOne.mockResolvedValue({ id: 1 });
    materials.findBy.mockResolvedValue([{ id: 3 }]);

    const result = await service.create(dto);

    expect(result).toEqual({ id: 1, articleCode: 'SC-1024' });
    expect(products.create).toHaveBeenCalledWith(
      expect.objectContaining({
        group: { id: 1 },
        materials: [{ id: 3 }],
      }),
    );
  });

  it('rejects a duplicate article code', async () => {
    products.findOne.mockResolvedValue({ id: 9 });
    await expect(service.create(dto)).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects an unknown group', async () => {
    products.findOne.mockResolvedValue(null);
    groups.findOne.mockResolvedValue(null);
    await expect(service.create(dto)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects unknown material ids', async () => {
    products.findOne.mockResolvedValue(null);
    groups.findOne.mockResolvedValue({ id: 1 });
    materials.findBy.mockResolvedValue([]);
    await expect(service.create(dto)).rejects.toThrow(
      'Unknown material id(s): 3',
    );
  });

  it('paginates the list', async () => {
    products.findAndCount.mockResolvedValue([[{ id: 1 }], 30]);
    const result = await service.findAll({ page: 2, limit: 25 });
    expect(result.meta).toEqual({
      page: 2,
      limit: 25,
      total: 30,
      totalPages: 2,
    });
    expect(products.findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({ skip: 25, take: 25 }),
    );
  });

  it('throws NotFound for a missing product', async () => {
    products.findOne.mockResolvedValue(null);
    await expect(service.findOne(5)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates only provided fields', async () => {
    const existing = { id: 1, articleCode: 'SC-1024', name: 'Old' };
    products.findOne.mockResolvedValue(existing);
    await service.update(1, { name: 'New' });
    expect(products.save).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'New', articleCode: 'SC-1024' }),
    );
    expect(groups.findOne).not.toHaveBeenCalled();
  });

  it('removes an existing product', async () => {
    const existing = { id: 1 };
    products.findOne.mockResolvedValue(existing);
    await service.remove(1);
    expect(products.remove).toHaveBeenCalledWith(existing);
  });
});
