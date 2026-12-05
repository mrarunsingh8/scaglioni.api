import { CreateProductDto } from "./create-product.dto.js";
import { UpdateProductDto } from "./update-product.dto.js";
import { QueryProductDto } from "./query-product.dto.js";
import { CreateVariantDto } from "./create-variant.dto.js";
import { UpdateVariantDto } from "./update-variant.dto.js";
import { GenerateVariantsDto } from "./generate-variants.dto.js";
import { ProductSortEnum } from "../enums/product.enums.js";
import { validate, validationErrors } from "../../../test/utils/validate.js";

const validProduct = {
  articleNum: "03",
  title: "Boot",
  type: "Boot",
  gender: "Men",
  season: "AW",
  year: 2026,
};

describe("CreateProductDto", () => {
  it("accepts a minimal valid product", async () => {
    await expect(
      validate(CreateProductDto, validProduct),
    ).resolves.toBeInstanceOf(CreateProductDto);
  });

  it("accepts a full product", async () => {
    await expect(
      validate(CreateProductDto, {
        ...validProduct,
        slug: "aw-boot-03-men",
        description: "Brown boot",
        upperMaterial: "Nubuck Oily",
        images: ["https://cdn/x.jpg"],
        wholesalePrice: 89.5,
        availability: "Pre-order",
        isFeatured: true,
        isNewArrival: false,
        status: "Inactive",
        groupId: 1,
        attributeValueIds: [5, 9],
      }),
    ).resolves.toBeDefined();
  });

  it("requires the core fields", async () => {
    const errors = await validationErrors(CreateProductDto, {});
    for (const field of [
      "articleNum",
      "title",
      "type",
      "gender",
      "season",
      "year",
    ]) {
      expect(errors.some((e) => e.startsWith(field))).toBe(true);
    }
  });

  it.each([
    ["gender", "Kids"],
    ["season", "WINTER"],
    ["availability", "Maybe"],
    ["status", "Deleted"],
  ])("rejects an invalid %s enum", async (field, value) => {
    const errors = await validationErrors(CreateProductDto, {
      ...validProduct,
      [field]: value,
    });
    expect(errors.some((e) => e.startsWith(field))).toBe(true);
  });

  it.each(["Bad Slug", "UPPER", "trailing-", "a--b"])(
    'rejects slug "%s"',
    async (slug) => {
      expect(
        await validationErrors(CreateProductDto, { ...validProduct, slug }),
      ).toContain("slug must be lowercase letters, numbers and hyphens");
    },
  );

  it("rejects an article number over 20 characters", async () => {
    const errors = await validationErrors(CreateProductDto, {
      ...validProduct,
      articleNum: "x".repeat(21),
    });
    expect(errors.some((e) => e.startsWith("articleNum"))).toBe(true);
  });

  it.each([1999, 2101, 20.5])("rejects year %s", async (year) => {
    const errors = await validationErrors(CreateProductDto, {
      ...validProduct,
      year,
    });
    expect(errors.some((e) => e.startsWith("year"))).toBe(true);
  });

  it.each([0, -1, 10.123])(
    "rejects wholesalePrice %s",
    async (wholesalePrice) => {
      const errors = await validationErrors(CreateProductDto, {
        ...validProduct,
        wholesalePrice,
      });
      expect(errors.some((e) => e.startsWith("wholesalePrice"))).toBe(true);
    },
  );

  it("rejects duplicate or non-integer attribute value ids", async () => {
    expect(
      (
        await validationErrors(CreateProductDto, {
          ...validProduct,
          attributeValueIds: [1, 1],
        })
      ).length,
    ).toBeGreaterThan(0);
    expect(
      (
        await validationErrors(CreateProductDto, {
          ...validProduct,
          attributeValueIds: ["a"],
        })
      ).length,
    ).toBeGreaterThan(0);
  });

  it("rejects unknown fields (forbidNonWhitelisted)", async () => {
    expect(
      await validationErrors(CreateProductDto, {
        ...validProduct,
        color: "Brown",
      }),
    ).toContain("property color should not exist");
  });
});

describe("UpdateProductDto", () => {
  it("accepts an empty update", async () => {
    await expect(validate(UpdateProductDto, {})).resolves.toBeDefined();
  });

  it("still validates provided fields", async () => {
    expect(
      (await validationErrors(UpdateProductDto, { gender: "Kids" })).length,
    ).toBe(1);
  });
});

describe("QueryProductDto", () => {
  it("applies defaults", async () => {
    const q = await validate(QueryProductDto, {}, "query");
    expect(q).toMatchObject({
      page: 1,
      limit: 24,
      sort: ProductSortEnum.FEATURED,
    });
  });

  it("converts query strings to numbers and booleans", async () => {
    const q = await validate(
      QueryProductDto,
      {
        page: "2",
        limit: "10",
        year: "2026",
        groupId: "3",
        isFeatured: "false",
        inStock: "true",
      },
      "query",
    );
    expect(q).toMatchObject({
      page: 2,
      limit: 10,
      year: 2026,
      groupId: 3,
      isFeatured: false,
      inStock: true,
    });
  });

  it("parses attributeValueIds from a comma list or repeated params", async () => {
    expect(
      (await validate(QueryProductDto, { attributeValueIds: "3,12" }, "query"))
        .attributeValueIds,
    ).toEqual([3, 12]);
    expect(
      (
        await validate(
          QueryProductDto,
          { attributeValueIds: ["3", "12"] },
          "query",
        )
      ).attributeValueIds,
    ).toEqual([3, 12]);
  });

  it("rejects non-numeric attributeValueIds", async () => {
    expect(
      (
        await validationErrors(
          QueryProductDto,
          { attributeValueIds: "3,x" },
          "query",
        )
      ).length,
    ).toBe(1);
  });

  it.each(["color:Black", "color:Black,size:42", "heel-height:5 cm"])(
    'accepts attributes="%s"',
    async (attributes) => {
      await expect(
        validate(QueryProductDto, { attributes }, "query"),
      ).resolves.toBeDefined();
    },
  );

  it.each([
    "color",
    "color:",
    ":Black",
    "Color:Black",
    "color:Black,",
    "color:a:b",
  ])('rejects attributes="%s"', async (attributes) => {
    expect(
      await validationErrors(QueryProductDto, { attributes }, "query"),
    ).toContain('attributes must look like "color:Black,size:42"');
  });

  it.each([
    ["page", "0"],
    ["limit", "101"],
    ["limit", "0"],
    ["sort", "price"],
    ["isFeatured", "yes"],
  ])("rejects %s=%s", async (field, value) => {
    const errors = await validationErrors(
      QueryProductDto,
      { [field]: value },
      "query",
    );
    expect(errors.some((e) => e.startsWith(field))).toBe(true);
  });
});

describe("Variant DTOs", () => {
  it("CreateVariantDto requires at least one attribute value id", async () => {
    expect(
      (await validationErrors(CreateVariantDto, { attributeValueIds: [] }))
        .length,
    ).toBe(1);
    expect(
      (await validationErrors(CreateVariantDto, {})).length,
    ).toBeGreaterThan(0);
  });

  it("CreateVariantDto accepts a full variant", async () => {
    await expect(
      validate(CreateVariantDto, {
        attributeValueIds: [1, 4],
        sku: "X",
        stock: 0,
        wholesalePrice: 9.99,
      }),
    ).resolves.toBeDefined();
  });

  it("CreateVariantDto rejects negative stock", async () => {
    expect(
      await validationErrors(CreateVariantDto, {
        attributeValueIds: [1],
        stock: -1,
      }),
    ).toContain("stock must not be less than 0");
  });

  it("UpdateVariantDto does not allow changing the combination", async () => {
    expect(
      await validationErrors(UpdateVariantDto, { attributeValueIds: [1] }),
    ).toContain("property attributeValueIds should not exist");
  });

  it("UpdateVariantDto accepts a stock change", async () => {
    await expect(
      validate(UpdateVariantDto, { stock: 12 }),
    ).resolves.toMatchObject({ stock: 12 });
  });

  it("GenerateVariantsDto validates ids and stock", async () => {
    await expect(
      validate(GenerateVariantsDto, { attributeValueIds: [1, 2, 3], stock: 5 }),
    ).resolves.toBeDefined();
    expect(
      (
        await validationErrors(GenerateVariantsDto, {
          attributeValueIds: [1, 1],
        })
      ).length,
    ).toBe(1);
    expect(
      (
        await validationErrors(GenerateVariantsDto, {
          attributeValueIds: [1],
          stock: -2,
        })
      ).length,
    ).toBe(1);
  });
});
