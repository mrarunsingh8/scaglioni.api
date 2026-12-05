import { Attribute } from "../../src/attributes/entities/attribute.entity.js";
import { AttributeValue } from "../../src/attributes/entities/attribute-value.entity.js";
import {
  AttributeDeletePolicyEnum,
  AttributeDisplayTypeEnum,
} from "../../src/attributes/enums/attribute.enums.js";
import { StatusEnum } from "../../src/common/enums/StatusEnum.js";
import { Group } from "../../src/modules/group/entities/group.entity.js"; 
import { Product } from "../../src/products/entities/product.entity.js";
import { ProductVariant } from "../../src/products/entities/product-variant.entity.js";
import {
  AvailabilityEnum,
  GenderEnum,
  SeasonEnum,
} from "../../src/products/enums/product.enums.js";

const now = new Date("2026-01-01T00:00:00Z");

export function makeAttribute(overrides: Partial<Attribute> = {}): Attribute {
  return Object.assign(new Attribute(), {
    id: 1,
    name: "Color",
    slug: "color",
    displayType: AttributeDisplayTypeEnum.COLOR_SWATCH,
    isVariant: true,
    deletePolicy: AttributeDeletePolicyEnum.RESTRICT,
    sortOrder: 0,
    status: StatusEnum.ACTIVE,
    values: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
}

export const color = (o: Partial<Attribute> = {}) => makeAttribute(o);
export const size = (o: Partial<Attribute> = {}) =>
  makeAttribute({
    id: 2,
    name: "Size",
    slug: "size",
    displayType: AttributeDisplayTypeEnum.SIZE,
    sortOrder: 1,
    ...o,
  });
export const material = (o: Partial<Attribute> = {}) =>
  makeAttribute({
    id: 3,
    name: "Material",
    slug: "material",
    displayType: AttributeDisplayTypeEnum.TEXT,
    isVariant: false,
    deletePolicy: AttributeDeletePolicyEnum.DETACH,
    sortOrder: 2,
    ...o,
  });

export function makeValue(
  id: number,
  value: string,
  attribute: Attribute,
  overrides: Partial<AttributeValue> = {},
): AttributeValue {
  return Object.assign(new AttributeValue(), {
    id,
    value,
    attribute,
    attributeId: attribute.id,
    hexCode: null,
    sortOrder: 0,
    status: StatusEnum.ACTIVE,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
}

export function makeGroup(overrides: Partial<Group> = {}): Group {
  return Object.assign(new Group(), {
    id: 1,
    title: "Boot",
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
}

export function makeProduct(overrides: Partial<Product> = {}): Product {
  return Object.assign(new Product(), {
    id: 1,
    slug: "aw-boot-03-men",
    articleNum: "03",
    title: "Boot",
    description: null,
    type: "Boot",
    gender: GenderEnum.MEN,
    season: SeasonEnum.AW,
    year: 2026,
    upperMaterial: null,
    liningMaterial: null,
    soleMaterial: null,
    images: [],
    wholesalePrice: null,
    availability: AvailabilityEnum.IN_STOCK,
    isFeatured: false,
    isNewArrival: false,
    status: StatusEnum.ACTIVE,
    group: null,
    attributeValues: [],
    variants: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
}

export function makeVariant(
  id: number,
  values: AttributeValue[],
  overrides: Partial<ProductVariant> = {},
): ProductVariant {
  return Object.assign(new ProductVariant(), {
    id,
    productId: 1,
    sku: `SKU-${id}`,
    stock: 0,
    wholesalePrice: null,
    status: StatusEnum.ACTIVE,
    combinationKey: values
      .map((v) => v.id)
      .sort((a, b) => a - b)
      .join("-"),
    attributeValues: values,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
}
