import {
  color,
  makeProduct,
  makeValue,
  makeVariant,
  material,
  size,
} from "../../../test/utils/fixtures.js";

/** Runs the @AfterLoad hook the way TypeORM does after loading an entity */
const load = (product: ReturnType<typeof makeProduct>) => {
  (product as unknown as { computeOptions(): void }).computeOptions();
  return product;
};

describe("Product entity – computed fields", () => {
  const brown = makeValue(1, "Brown", color(), {
    hexCode: "#6B4226",
    sortOrder: 1,
  });
  const black = makeValue(2, "Black", color(), { sortOrder: 0 });
  const s42 = makeValue(4, "42", size(), { sortOrder: 42 });
  const s41 = makeValue(3, "41", size(), { sortOrder: 41 });
  const leather = makeValue(6, "Leather", material());

  it("sums stock across variants", () => {
    const product = load(
      makeProduct({
        variants: [
          makeVariant(1, [brown, s41], { stock: 3 }),
          makeVariant(2, [brown, s42], { stock: 4 }),
        ],
      }),
    );
    expect(product.totalStock).toBe(7);
  });

  it("sets totalStock to 0 when there are no variants", () => {
    expect(load(makeProduct({ variants: [] })).totalStock).toBe(0);
  });

  it("leaves totalStock undefined when variants were not loaded", () => {
    expect(
      load(makeProduct({ variants: undefined })).totalStock,
    ).toBeUndefined();
  });

  it("groups product and variant values by attribute, de-duplicated and sorted", () => {
    const product = load(
      makeProduct({
        attributeValues: [leather],
        variants: [
          makeVariant(1, [brown, s42]),
          makeVariant(2, [brown, s41]),
          makeVariant(3, [black, s41]),
        ],
      }),
    );

    expect(product.options).toEqual([
      {
        attribute: expect.objectContaining({
          id: 1,
          name: "Color",
          isVariant: true,
        }),
        values: [
          { id: 2, value: "Black", hexCode: null, sortOrder: 0 },
          { id: 1, value: "Brown", hexCode: "#6B4226", sortOrder: 1 },
        ],
      },
      {
        attribute: expect.objectContaining({ id: 2, name: "Size" }),
        values: [
          expect.objectContaining({ value: "41" }),
          expect.objectContaining({ value: "42" }),
        ],
      },
      {
        attribute: expect.objectContaining({
          id: 3,
          name: "Material",
          isVariant: false,
        }),
        values: [expect.objectContaining({ value: "Leather" })],
      },
    ]);
  });

  it("breaks sort-order ties by name, numerically (same order as GET /attributes)", () => {
    const product = load(
      makeProduct({
        variants: [
          makeVariant(1, [
            makeValue(11, "Yellow", color()),
            makeValue(21, "10", size()),
          ]),
          makeVariant(2, [
            makeValue(12, "Brown", color()),
            makeValue(22, "9", size()),
          ]),
        ],
      }),
    );
    expect(product.options!.map((o) => o.values.map((v) => v.value))).toEqual([
      ["Brown", "Yellow"],
      ["9", "10"],
    ]);
  });

  it("does not expose internal attribute fields in options", () => {
    const product = load(makeProduct({ attributeValues: [leather] }));
    expect(Object.keys(product.options![0].attribute).sort()).toEqual(
      ["displayType", "id", "isVariant", "name", "slug", "sortOrder"].sort(),
    );
  });

  it("skips options when values were loaded without their attribute", () => {
    const bare = Object.assign(makeValue(9, "X", color()), {
      attribute: undefined,
    });
    const product = load(makeProduct({ attributeValues: [bare as never] }));
    expect(product.options).toBeUndefined();
  });

  it("skips options when there are no values", () => {
    expect(load(makeProduct()).options).toBeUndefined();
  });
});
