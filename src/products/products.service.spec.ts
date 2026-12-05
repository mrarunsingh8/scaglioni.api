import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { ProductsService } from "./products.service.js";
import { Product } from "./entities/product.entity.js";
import { ProductVariant } from "./entities/product-variant.entity.js";
import { Group } from "../modules/group/entities/group.entity.js"; 
import { AttributeValue } from "../attributes/entities/attribute-value.entity.js";
import {
  AvailabilityEnum,
  GenderEnum,
  ProductSortEnum,
  SeasonEnum,
} from "./enums/product.enums.js";
import { StatusEnum } from "../common/enums/StatusEnum.js";
import type { CreateProductDto } from "./dto/create-product.dto.js";
import {
  createMockDataSource,
  createMockQueryBuilder,
  createMockRepository,
  whereClauses,
  whereParams,
  type MockRepository,
} from "../../test/utils/mocks.js";
import {
  color,
  makeGroup,
  makeProduct,
  makeValue,
  makeVariant,
  material,
  size,
} from "../../test/utils/fixtures.js";

describe("ProductsService", () => {
  let service: ProductsService;
  let productRepo: MockRepository;
  let variantRepo: MockRepository;
  let groupRepo: MockRepository;
  let valueRepo: MockRepository;
  let dataSource: ReturnType<typeof createMockDataSource>;

  // Shared attribute values: Color (variant), Size (variant), Material (descriptive)
  const brown = makeValue(1, "Brown", color());
  const yellow = makeValue(2, "Yellow", color());
  const s41 = makeValue(3, "41", size(), { sortOrder: 41 });
  const s42 = makeValue(4, "42", size(), { sortOrder: 42 });
  const leather = makeValue(6, "Leather", material());

  const baseDto: CreateProductDto = {
    articleNum: "03",
    title: "Boot",
    type: "Boot",
    gender: GenderEnum.MEN,
    season: SeasonEnum.AW,
    year: 2026,
  };

  /** valueRepo.find resolves the ids that exist among `pool` */
  const valuesExist = (...pool: AttributeValue[]) =>
    valueRepo.find.mockImplementation(
      ({ where }: { where: { id: { value: number[] } } }) =>
        Promise.resolve(pool.filter((v) => where.id.value.includes(v.id))),
    );

  beforeEach(async () => {
    productRepo = createMockRepository();
    variantRepo = createMockRepository();
    groupRepo = createMockRepository();
    valueRepo = createMockRepository();
    dataSource = createMockDataSource();

    // save() assigns an id like the database would
    productRepo.save.mockImplementation((p: Product) =>
      Promise.resolve({ ...p, id: p.id ?? 1 }),
    );
    variantRepo.save.mockImplementation((v: ProductVariant) =>
      Promise.resolve({ ...v, id: v.id ?? 10 }),
    );

    const module = await Test.createTestingModule({
      providers: [
        ProductsService,
        { provide: getRepositoryToken(Product), useValue: productRepo },
        { provide: getRepositoryToken(ProductVariant), useValue: variantRepo },
        { provide: getRepositoryToken(Group), useValue: groupRepo },
        { provide: getRepositoryToken(AttributeValue), useValue: valueRepo },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get(ProductsService);
  });

  // ───────────────────────── create ─────────────────────────

  describe("create", () => {
    beforeEach(() => productRepo.findOne.mockResolvedValue(makeProduct()));

    it("generates the slug from season, title, article number and gender", async () => {
      await service.create(baseDto);
      expect(productRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ slug: "aw-boot-03-men" }),
      );
    });

    it("normalises spaces and accents in the generated slug", async () => {
      await service.create({
        ...baseDto,
        title: "Città Élan",
        articleNum: "D 22",
      });
      expect(productRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ slug: "aw-citta-elan-d-22-men" }),
      );
    });

    it("uses an explicit slug", async () => {
      await service.create({ ...baseDto, slug: "custom-boot" });
      expect(productRepo.exists).toHaveBeenCalledWith({
        where: { slug: "custom-boot" },
      });
      expect(productRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ slug: "custom-boot" }),
      );
    });

    it("throws Conflict when the slug is taken", async () => {
      productRepo.exists.mockResolvedValueOnce(true);
      await expect(service.create(baseDto)).rejects.toThrow(ConflictException);
      expect(productRepo.save).not.toHaveBeenCalled();
    });

    it("links the sole group", async () => {
      const group = makeGroup();
      groupRepo.findOne.mockResolvedValueOnce(group);

      await service.create({ ...baseDto, groupId: 1 });

      expect(productRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ group }),
      );
    });

    it("throws NotFound for an unknown group", async () => {
      await expect(service.create({ ...baseDto, groupId: 9 })).rejects.toThrow(
        /Group 9 not found/,
      );
    });

    it("links descriptive attribute values", async () => {
      valuesExist(leather);
      await service.create({ ...baseDto, attributeValueIds: [6] });
      expect(productRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ attributeValues: [leather] }),
      );
    });

    it("defaults to no group and no attribute values", async () => {
      await service.create(baseDto);
      expect(productRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ group: null, attributeValues: [] }),
      );
    });

    it("rejects stock (variant) values on the product itself", async () => {
      valuesExist(brown);
      await expect(
        service.create({ ...baseDto, attributeValueIds: [1] }),
      ).rejects.toThrow(BadRequestException);
    });

    it("throws NotFound listing the missing attribute value ids", async () => {
      valuesExist(leather);
      await expect(
        service.create({ ...baseDto, attributeValueIds: [6, 77, 88] }),
      ).rejects.toThrow("Attribute value(s) not found: 77, 88");
    });

    it("returns the reloaded product with relations", async () => {
      const reloaded = makeProduct({ id: 1 });
      productRepo.findOne.mockResolvedValue(reloaded);

      await expect(service.create(baseDto)).resolves.toBe(reloaded);
      expect(productRepo.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          relations: expect.any(Object),
        }),
      );
    });
  });

  // ───────────────────────── findAll ─────────────────────────

  describe("findAll", () => {
    const setup = (result: Product[] = [], total = result.length) => {
      const qb = createMockQueryBuilder(result, total);
      productRepo.createQueryBuilder.mockReturnValue(qb);
      return qb;
    };

    it("returns paginated data with meta (24 per page by default)", async () => {
      const qb = setup([makeProduct()], 50);

      const result = await service.findAll({});

      expect(qb.skip).toHaveBeenCalledWith(0);
      expect(qb.take).toHaveBeenCalledWith(24);
      expect(result.meta).toEqual({
        total: 50,
        page: 1,
        limit: 24,
        totalPages: 3,
      });
      expect(result.data).toHaveLength(1);
    });

    it("applies page and limit", async () => {
      const qb = setup([], 0);
      const result = await service.findAll({ page: 3, limit: 10 });
      expect(qb.skip).toHaveBeenCalledWith(20);
      expect(qb.take).toHaveBeenCalledWith(10);
      expect(result.meta.totalPages).toBe(0);
    });

    it("loads group, attribute values and variants", async () => {
      const qb = setup();
      await service.findAll({});
      const joins = qb.leftJoinAndSelect.mock.calls.map((c) => c[0]);
      expect(joins).toEqual(
        expect.arrayContaining([
          "product.group",
          "product.attributeValues",
          "product.variants",
          "variant.attributeValues",
        ]),
      );
    });

    it("applies no filters when none are given", async () => {
      const qb = setup();
      await service.findAll({});
      expect(qb.andWhere).not.toHaveBeenCalled();
    });

    it("applies simple field filters", async () => {
      const qb = setup();
      await service.findAll({
        gender: GenderEnum.WOMEN,
        season: SeasonEnum.SS,
        year: 2026,
        type: "Sandal",
        availability: AvailabilityEnum.PRE_ORDER,
        groupId: 4,
        status: StatusEnum.ACTIVE,
      });

      expect(whereParams(qb)).toMatchObject({
        gender: GenderEnum.WOMEN,
        season: SeasonEnum.SS,
        year: 2026,
        type: "Sandal",
        availability: AvailabilityEnum.PRE_ORDER,
        groupId: 4,
        status: StatusEnum.ACTIVE,
      });
    });

    it("applies boolean filters including false", async () => {
      const qb = setup();
      await service.findAll({ isFeatured: false, isNewArrival: true });
      expect(whereParams(qb)).toMatchObject({
        isFeatured: false,
        isNewArrival: true,
      });
    });

    it("searches title, article number and description", async () => {
      const qb = setup();
      await service.findAll({ search: "  boot " });
      // the search is wrapped in Brackets; its param is set when the bracket is built
      expect(qb.andWhere).toHaveBeenCalledTimes(1);
    });

    it("filters by attribute slug:value pairs", async () => {
      const qb = setup();
      await service.findAll({ attributes: "color:Brown,size:42" });

      const clauses = whereClauses(qb);
      expect(clauses).toHaveLength(2);
      expect(clauses[0]).toContain(
        "a.slug = :a0Slug AND av.value ILIKE :a0Val",
      );
      expect(whereParams(qb)).toMatchObject({
        a0Slug: "color",
        a0Val: "Brown",
        a1Slug: "size",
        a1Val: "42",
      });
    });

    it("filters by attribute value ids", async () => {
      const qb = setup();
      await service.findAll({ attributeValueIds: [3, 12] });
      expect(whereParams(qb)).toMatchObject({ v0Id: 3, v1Id: 12 });
    });

    it("matches attribute filters on the product and on its variants", async () => {
      const qb = setup();
      await service.findAll({ attributes: "color:Brown" });
      const [clause] = whereClauses(qb);
      expect(clause).toContain("product_attribute_values");
      expect(clause).toContain("variant_attribute_values");
      expect(clause).not.toContain("pv.stock > 0");
    });

    it("inStock requires stock on the matching variant and on the product", async () => {
      const qb = setup();
      await service.findAll({ attributes: "size:42", inStock: true });
      const clauses = whereClauses(qb);
      expect(clauses[0]).toContain("pv.stock > 0");
      expect(clauses.at(-1)).toContain("product_variants pv");
    });

    it.each([
      [ProductSortEnum.NEWEST, "product.createdAt", "DESC"],
      [ProductSortEnum.TITLE_ASC, "product.title", "ASC"],
      [ProductSortEnum.TITLE_DESC, "product.title", "DESC"],
      [ProductSortEnum.ARTICLE, "product.articleNum", "ASC"],
      [ProductSortEnum.FEATURED, "product.isFeatured", "DESC"],
      [undefined, "product.isFeatured", "DESC"],
    ])("sort=%s orders by %s %s", async (sort, column, dir) => {
      const qb = setup();
      await service.findAll({ sort });
      expect(qb.orderBy).toHaveBeenCalledWith(column, dir);
    });

    it("always adds a stable tie-breaker order", async () => {
      const qb = setup();
      await service.findAll({});
      expect(qb.addOrderBy).toHaveBeenCalledWith("product.id", "DESC");
    });
  });

  // ───────────────────────── findOne / findBySlug ─────────────────────────

  describe("findOne", () => {
    it("returns the product with relations", async () => {
      const product = makeProduct();
      productRepo.findOne.mockResolvedValueOnce(product);
      await expect(service.findOne(1)).resolves.toBe(product);
      expect(productRepo.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          relations: expect.objectContaining({ variants: expect.any(Object) }),
        }),
      );
    });

    it("throws NotFound when missing", async () => {
      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });
  });

  describe("findBySlug", () => {
    it("returns the product", async () => {
      const product = makeProduct();
      productRepo.findOne.mockResolvedValueOnce(product);
      await expect(service.findBySlug("aw-boot-03-men")).resolves.toBe(product);
      expect(productRepo.findOne).toHaveBeenCalledWith(
        expect.objectContaining({ where: { slug: "aw-boot-03-men" } }),
      );
    });

    it("throws NotFound when missing", async () => {
      await expect(service.findBySlug("nope")).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ───────────────────────── findRelated ─────────────────────────

  describe("findRelated", () => {
    it("puts products with the same title before same-group ones and applies the limit", async () => {
      productRepo.findOne.mockResolvedValueOnce(
        makeProduct({ group: makeGroup() }),
      );
      const qb = createMockQueryBuilder([
        makeProduct({ id: 2, title: "Hector" }),
        makeProduct({ id: 3, title: "Boot" }),
        makeProduct({ id: 4, title: "Olimpo" }),
      ]);
      productRepo.createQueryBuilder.mockReturnValue(qb);

      const result = await service.findRelated(1, 2);

      expect(result.map((p) => p.id)).toEqual([3, 2]);
      expect(qb.where).toHaveBeenCalledWith("product.id != :id", { id: 1 });
      expect(qb.take).toHaveBeenCalledWith(4);
    });

    it("throws NotFound for an unknown product", async () => {
      await expect(service.findRelated(99)).rejects.toThrow(NotFoundException);
    });
  });

  // ───────────────────────── update ─────────────────────────

  describe("update", () => {
    it("updates plain fields", async () => {
      productRepo.findOne.mockResolvedValue(makeProduct());
      await service.update(1, { title: "Boot Pro", wholesalePrice: 99.5 });
      expect(productRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Boot Pro", wholesalePrice: 99.5 }),
      );
    });

    it("changes the slug when it is free", async () => {
      productRepo.findOne.mockResolvedValue(makeProduct());
      await service.update(1, { slug: "new-slug" });
      expect(productRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ slug: "new-slug" }),
      );
    });

    it("throws Conflict when the new slug is taken", async () => {
      productRepo.findOne.mockResolvedValue(makeProduct());
      productRepo.exists.mockResolvedValueOnce(true);
      await expect(service.update(1, { slug: "taken" })).rejects.toThrow(
        ConflictException,
      );
    });

    it("does not check the slug when unchanged", async () => {
      productRepo.findOne.mockResolvedValue(makeProduct());
      await service.update(1, { slug: "aw-boot-03-men" });
      expect(productRepo.exists).not.toHaveBeenCalled();
    });

    it("sets and clears the group", async () => {
      productRepo.findOne.mockResolvedValue(
        makeProduct({ group: makeGroup() }),
      );
      await service.update(1, { groupId: 0 });
      expect(productRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ group: null }),
      );
    });

    it("replaces the descriptive attribute values", async () => {
      productRepo.findOne.mockResolvedValue(
        makeProduct({ attributeValues: [leather] }),
      );
      await service.update(1, { attributeValueIds: [] });
      expect(productRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ attributeValues: [] }),
      );
    });

    it("rejects variant values", async () => {
      productRepo.findOne.mockResolvedValue(makeProduct());
      valuesExist(s42);
      await expect(
        service.update(1, { attributeValueIds: [4] }),
      ).rejects.toThrow(BadRequestException);
    });

    it("throws NotFound for an unknown product", async () => {
      await expect(service.update(1, { title: "X" })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ───────────────────────── remove ─────────────────────────

  describe("remove", () => {
    it("removes the product", async () => {
      const product = makeProduct();
      productRepo.findOne.mockResolvedValueOnce(product);
      await expect(service.remove(1)).resolves.toEqual({
        message: "Product deleted successfully",
      });
      expect(productRepo.remove).toHaveBeenCalledWith(product);
    });

    it("throws NotFound for an unknown product", async () => {
      await expect(service.remove(1)).rejects.toThrow(NotFoundException);
      expect(productRepo.remove).not.toHaveBeenCalled();
    });
  });

  // ───────────────────────── variants ─────────────────────────

  describe("findVariants", () => {
    it("lists the variants of a product", async () => {
      productRepo.findOne.mockResolvedValueOnce(makeProduct());
      variantRepo.find.mockResolvedValueOnce([makeVariant(1, [brown, s42])]);
      await expect(service.findVariants(1)).resolves.toHaveLength(1);
      expect(variantRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: { productId: 1 } }),
      );
    });

    it("throws NotFound for an unknown product", async () => {
      await expect(service.findVariants(1)).rejects.toThrow(NotFoundException);
    });
  });

  describe("createVariant", () => {
    beforeEach(() => {
      productRepo.findOne.mockResolvedValue(makeProduct());
      valuesExist(brown, yellow, s41, s42, leather);
    });

    it("creates a variant with an auto SKU and a sorted combination key", async () => {
      variantRepo.findOne.mockResolvedValue(makeVariant(10, [brown, s42])); // final reload

      await service.createVariant(1, { attributeValueIds: [4, 1], stock: 7 });

      expect(variantRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          productId: 1,
          stock: 7,
          sku: "AW-BOOT-03-MEN-BROWN-42",
          combinationKey: "1-4",
          attributeValues: [brown, s42], // ordered by attribute sortOrder
        }),
      );
    });

    it("does not pass attributeValueIds through to the entity", async () => {
      variantRepo.findOne.mockResolvedValue(makeVariant(10, [brown]));
      await service.createVariant(1, { attributeValueIds: [1] });
      expect(variantRepo.create.mock.calls[0][0]).not.toHaveProperty(
        "attributeValueIds",
      );
    });

    it("uses an explicit SKU", async () => {
      variantRepo.findOne.mockResolvedValue(makeVariant(10, [brown]));
      await service.createVariant(1, { attributeValueIds: [1], sku: "MY-SKU" });
      expect(variantRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ sku: "MY-SKU" }),
      );
    });

    it("throws Conflict when the SKU is in use", async () => {
      variantRepo.exists
        .mockResolvedValueOnce(false) // combination
        .mockResolvedValueOnce(true); // sku
      await expect(
        service.createVariant(1, { attributeValueIds: [1], sku: "X" }),
      ).rejects.toThrow('SKU "X" is already in use');
    });

    it("throws Conflict for a duplicate combination", async () => {
      variantRepo.exists.mockResolvedValueOnce(true);
      await expect(
        service.createVariant(1, { attributeValueIds: [1, 4] }),
      ).rejects.toThrow("Variant Color: Brown, Size: 42 already exists");
      expect(variantRepo.save).not.toHaveBeenCalled();
    });

    it("rejects descriptive (non-stock) values", async () => {
      await expect(
        service.createVariant(1, { attributeValueIds: [1, 6] }),
      ).rejects.toThrow(/are not stock attributes/);
    });

    it("rejects two values of the same attribute", async () => {
      await expect(
        service.createVariant(1, { attributeValueIds: [1, 2] }),
      ).rejects.toThrow("A variant can have only one value per attribute");
    });

    it("requires the same attributes as the existing variants", async () => {
      variantRepo.findOne.mockResolvedValueOnce(makeVariant(1, [yellow, s41]));
      await expect(
        service.createVariant(1, { attributeValueIds: [1] }),
      ).rejects.toThrow(
        "Variants of this product must use exactly: Color + Size",
      );
    });

    it("accepts a new combination with the same attribute set", async () => {
      variantRepo.findOne
        .mockResolvedValueOnce(makeVariant(1, [yellow, s41])) // existing variant
        .mockResolvedValueOnce(makeVariant(10, [brown, s42])); // reload
      await expect(
        service.createVariant(1, { attributeValueIds: [1, 4] }),
      ).resolves.toMatchObject({ id: 10 });
    });

    it("throws NotFound for unknown values", async () => {
      await expect(
        service.createVariant(1, { attributeValueIds: [1, 99] }),
      ).rejects.toThrow("Attribute value(s) not found: 99");
    });

    it("throws NotFound for an unknown product", async () => {
      productRepo.findOne.mockResolvedValue(null);
      await expect(
        service.createVariant(9, { attributeValueIds: [1] }),
      ).rejects.toThrow("Product not found");
    });
  });

  describe("generateVariants", () => {
    beforeEach(() => {
      productRepo.findOne.mockResolvedValue(makeProduct());
      valuesExist(brown, yellow, s41, s42, leather);
    });

    it("creates every combination (2 colours × 2 sizes = 4) in one transaction", async () => {
      const result = await service.generateVariants(1, {
        attributeValueIds: [1, 2, 3, 4],
        stock: 5,
      });

      const saved = dataSource.manager.save.mock
        .calls[0][1] as ProductVariant[];
      expect(dataSource.transaction).toHaveBeenCalledTimes(1);
      expect(saved).toHaveLength(4);
      expect(saved.map((v) => v.combinationKey).sort()).toEqual([
        "1-3",
        "1-4",
        "2-3",
        "2-4",
      ]);
      expect(saved.every((v) => v.stock === 5 && v.productId === 1)).toBe(true);
      expect(saved.map((v) => v.sku)).toContain("AW-BOOT-03-MEN-YELLOW-41");
      expect(result).toMatchObject({ created: 4, skipped: 0 });
    });

    it("defaults stock to 0", async () => {
      await service.generateVariants(1, { attributeValueIds: [1, 3] });
      const saved = dataSource.manager.save.mock
        .calls[0][1] as ProductVariant[];
      expect(saved[0].stock).toBe(0);
    });

    it("works with a single attribute", async () => {
      const result = await service.generateVariants(1, {
        attributeValueIds: [3, 4],
      });
      expect(result.created).toBe(2);
    });

    it("skips combinations that already exist", async () => {
      variantRepo.find
        .mockResolvedValueOnce([{ id: 1, combinationKey: "1-3" }]) // existing keys
        .mockResolvedValueOnce([]); // final findVariants

      const result = await service.generateVariants(1, {
        attributeValueIds: [1, 2, 3, 4],
      });

      expect(result).toMatchObject({ created: 3, skipped: 1 });
    });

    it("throws Conflict when a generated SKU is already used elsewhere", async () => {
      variantRepo.find
        .mockResolvedValueOnce([]) // existing keys
        .mockResolvedValueOnce([{ sku: "AW-BOOT-03-MEN-BROWN-41" }]); // taken skus

      await expect(
        service.generateVariants(1, { attributeValueIds: [1, 3] }),
      ).rejects.toThrow("SKU(s) already in use: AW-BOOT-03-MEN-BROWN-41");
      expect(dataSource.transaction).not.toHaveBeenCalled();
    });

    it("rejects descriptive values", async () => {
      await expect(
        service.generateVariants(1, { attributeValueIds: [1, 6] }),
      ).rejects.toThrow(BadRequestException);
    });

    it("requires the same attributes as the existing variants", async () => {
      variantRepo.findOne.mockResolvedValueOnce(makeVariant(1, [brown, s41]));
      await expect(
        service.generateVariants(1, { attributeValueIds: [1, 2] }),
      ).rejects.toThrow(/must use exactly: Color \+ Size/);
    });
  });

  describe("updateVariant", () => {
    it("updates stock and price", async () => {
      variantRepo.findOne.mockResolvedValue(
        makeVariant(1, [brown, s42], { stock: 2 }),
      );
      await service.updateVariant(1, { stock: 12, wholesalePrice: 80 });
      expect(variantRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ stock: 12, wholesalePrice: 80 }),
      );
    });

    it("throws Conflict when the new SKU is used by another variant", async () => {
      variantRepo.findOne.mockResolvedValue(makeVariant(1, [brown]));
      variantRepo.exists.mockResolvedValueOnce(true);
      await expect(service.updateVariant(1, { sku: "TAKEN" })).rejects.toThrow(
        ConflictException,
      );
      expect(variantRepo.exists).toHaveBeenCalledWith({
        where: {
          sku: "TAKEN",
          id: expect.objectContaining({ _type: "not", _value: 1 }),
        },
      });
    });

    it("does not check the SKU when unchanged", async () => {
      variantRepo.findOne.mockResolvedValue(makeVariant(1, [brown]));
      await service.updateVariant(1, { sku: "SKU-1" });
      expect(variantRepo.exists).not.toHaveBeenCalled();
    });

    it("throws NotFound for an unknown variant", async () => {
      await expect(service.updateVariant(99, { stock: 1 })).rejects.toThrow(
        "Variant not found",
      );
    });
  });

  describe("removeVariant", () => {
    it("removes the variant", async () => {
      const variant = makeVariant(1, [brown]);
      variantRepo.findOne.mockResolvedValueOnce(variant);
      await expect(service.removeVariant(1)).resolves.toEqual({
        message: "Variant deleted successfully",
      });
      expect(variantRepo.remove).toHaveBeenCalledWith(variant);
    });

    it("throws NotFound for an unknown variant", async () => {
      await expect(service.removeVariant(99)).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
