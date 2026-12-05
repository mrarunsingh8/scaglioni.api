import { CreateAttributeDto } from "./create-attribute.dto.js";
import { UpdateAttributeDto } from "./update-attribute.dto.js";
import { QueryAttributeDto } from "./query-attribute.dto.js";
import { CreateAttributeValueDto } from "./create-attribute-value.dto.js";
import { UpdateAttributeValueDto } from "./update-attribute-value.dto.js";
import { validate, validationErrors } from "../../../test/utils/validate.js";

describe("CreateAttributeDto", () => {
  it("accepts a full attribute", async () => {
    await expect(
      validate(CreateAttributeDto, {
        name: "Color",
        slug: "color",
        displayType: "color_swatch",
        isVariant: true,
        deletePolicy: "restrict",
        sortOrder: 0,
        status: "Active",
      }),
    ).resolves.toBeDefined();
  });

  it("requires a non-empty name", async () => {
    expect(
      (await validationErrors(CreateAttributeDto, {})).length,
    ).toBeGreaterThan(0);
    expect(await validationErrors(CreateAttributeDto, { name: "" })).toContain(
      "name should not be empty",
    );
  });

  it("rejects a name over 100 characters", async () => {
    expect(
      (await validationErrors(CreateAttributeDto, { name: "x".repeat(101) }))
        .length,
    ).toBe(1);
  });

  it.each([
    ["displayType", "dropdown"],
    ["deletePolicy", "soft"],
    ["isVariant", "yes"],
    ["slug", "Has Space"],
  ])("rejects %s=%s", async (field, value) => {
    const errors = await validationErrors(CreateAttributeDto, {
      name: "Color",
      [field]: value,
    });
    expect(errors.some((e) => e.startsWith(field))).toBe(true);
  });
});

describe("UpdateAttributeDto", () => {
  it("accepts partial updates", async () => {
    await expect(
      validate(UpdateAttributeDto, { sortOrder: 3 }),
    ).resolves.toBeDefined();
  });
});

describe("QueryAttributeDto", () => {
  it("converts boolean query strings", async () => {
    await expect(
      validate(
        QueryAttributeDto,
        { withValues: "true", isVariant: "false" },
        "query",
      ),
    ).resolves.toMatchObject({ withValues: true, isVariant: false });
  });

  it("rejects other values", async () => {
    expect(
      (await validationErrors(QueryAttributeDto, { withValues: "1" }, "query"))
        .length,
    ).toBe(1);
  });
});

describe("Attribute value DTOs", () => {
  it("accepts a value with a hex colour", async () => {
    await expect(
      validate(CreateAttributeValueDto, { value: "Brown", hexCode: "#6B4226" }),
    ).resolves.toBeDefined();
  });

  it.each(["6B4226", "#6B42", "#GGGGGG", "brown"])(
    'rejects hexCode "%s"',
    async (hexCode) => {
      expect(
        await validationErrors(CreateAttributeValueDto, {
          value: "Brown",
          hexCode,
        }),
      ).toContain("hexCode must look like #RRGGBB");
    },
  );

  it("requires a value", async () => {
    expect(
      await validationErrors(CreateAttributeValueDto, { value: "" }),
    ).toContain("value should not be empty");
  });

  it("update accepts partial data but still validates", async () => {
    await expect(
      validate(UpdateAttributeValueDto, { status: "Inactive" }),
    ).resolves.toBeDefined();
    expect(
      (await validationErrors(UpdateAttributeValueDto, { status: "Gone" }))
        .length,
    ).toBe(1);
  });
});
