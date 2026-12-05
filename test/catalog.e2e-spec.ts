/**
 * Full catalogue flow against a real PostgreSQL database.
 *
 * ⚠️  The database is DROPPED and recreated. For safety this suite only runs when
 *     DB_DATABASE ends with "_test", e.g.
 *       DB_DATABASE=scaglioni_test npm run test:e2e
 */
import { ValidationPipe, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { DataSource } from "typeorm";
import { AppModule } from "../src/app.module.js";

const dbName = process.env.DB_DATABASE ?? "";
const canRun = dbName.endsWith("_test");

describe.skipIf(!canRun)("Catalog (e2e)", () => {
  let app: INestApplication;
  const http = () => request(app.getHttpServer());

  // ids filled in as the flow progresses
  const ids = {} as Record<string, number>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        transform: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
    await app.get(DataSource).synchronize(true); // drop + recreate schema
  });

  afterAll(() => app?.close());

  it("creates attributes", async () => {
    ids.color = (
      await http()
        .post("/attributes")
        .send({ name: "Color", displayType: "color_swatch", isVariant: true })
        .expect(201)
    ).body.id;
    ids.size = (
      await http()
        .post("/attributes")
        .send({
          name: "Size",
          displayType: "size",
          isVariant: true,
          sortOrder: 1,
        })
        .expect(201)
    ).body.id;
    const material = await http()
      .post("/attributes")
      .send({ name: "Material", deletePolicy: "detach", sortOrder: 2 })
      .expect(201);
    ids.material = material.body.id;
    expect(material.body).toMatchObject({
      slug: "material",
      isVariant: false,
      deletePolicy: "detach",
    });
  });

  it("rejects duplicates and invalid policies", async () => {
    await http().post("/attributes").send({ name: "Color" }).expect(409);
    await http()
      .post("/attributes")
      .send({ name: "Width", isVariant: true, deletePolicy: "detach" })
      .expect(400);
  });

  it("adds values", async () => {
    const add = async (attr: number, value: string, extra = {}) =>
      (
        await http()
          .post(`/attributes/${attr}/values`)
          .send({ value, ...extra })
          .expect(201)
      ).body.id as number;
    ids.brown = await add(ids.color, "Brown", { hexCode: "#6B4226" });
    ids.yellow = await add(ids.color, "Yellow");
    ids.s41 = await add(ids.size, "41", { sortOrder: 41 });
    ids.s42 = await add(ids.size, "42", { sortOrder: 42 });
    ids.leather = await add(ids.material, "Leather");

    await http()
      .post(`/attributes/${ids.color}/values`)
      .send({ value: "Brown" })
      .expect(409);
    await http()
      .post(`/attributes/${ids.size}/values`)
      .send({ value: "Brown" })
      .expect(201); // other attribute: ok
  });

  it("lists attributes with values", async () => {
    const res = await http()
      .get("/attributes?withValues=true&isVariant=true")
      .expect(200);
    expect(res.body.map((a: { name: string }) => a.name)).toEqual([
      "Color",
      "Size",
    ]);
    expect(res.body[0].values.map((v: { value: string }) => v.value)).toEqual([
      "Brown",
      "Yellow",
    ]);
  });

  it("creates a group and a product", async () => {
    ids.group = (
      await http().post("/group").send({ title: "Boot" }).expect(201)
    ).body.id;
    const res = await http()
      .post("/products")
      .send({
        articleNum: "03",
        title: "Boot",
        type: "Boot",
        gender: "Men",
        season: "AW",
        year: 2026,
        wholesalePrice: 89.5,
        groupId: ids.group,
        attributeValueIds: [ids.leather],
      })
      .expect(201);
    ids.product = res.body.id;
    expect(res.body).toMatchObject({
      slug: "aw-boot-03-men",
      wholesalePrice: 89.5,
      group: { title: "Boot" },
    });
  });

  it("rejects stock values on the product and duplicate slugs", async () => {
    const base = {
      articleNum: "03",
      title: "Boot",
      type: "Boot",
      gender: "Men",
      season: "AW",
      year: 2026,
    };
    await http().post("/products").send(base).expect(409);
    await http()
      .post("/products")
      .send({ ...base, articleNum: "04", attributeValueIds: [ids.brown] })
      .expect(400);
  });

  it("generates variants and skips existing ones", async () => {
    const first = await http()
      .post(`/products/${ids.product}/variants/generate`)
      .send({
        attributeValueIds: [ids.brown, ids.yellow, ids.s41, ids.s42],
        stock: 5,
      })
      .expect(201);
    expect(first.body).toMatchObject({ created: 4, skipped: 0 });
    expect(first.body.variants.map((v: { sku: string }) => v.sku)).toContain(
      "AW-BOOT-03-MEN-BROWN-42",
    );

    const again = await http()
      .post(`/products/${ids.product}/variants/generate`)
      .send({ attributeValueIds: [ids.brown, ids.s41] })
      .expect(201);
    expect(again.body).toMatchObject({ created: 0, skipped: 1 });

    ids.yellow42 = first.body.variants.find((v: { sku: string }) =>
      v.sku.endsWith("YELLOW-42"),
    ).id;
  });

  it("enforces variant rules", async () => {
    const url = `/products/${ids.product}/variants`;
    await http()
      .post(url)
      .send({ attributeValueIds: [ids.brown, ids.s41] })
      .expect(409); // duplicate
    await http()
      .post(url)
      .send({ attributeValueIds: [ids.brown] })
      .expect(400); // wrong attribute set
    await http()
      .post(url)
      .send({ attributeValueIds: [ids.brown, ids.yellow] })
      .expect(400); // 2 colours
    await http()
      .post(url)
      .send({ attributeValueIds: [ids.leather] })
      .expect(400); // not a stock attribute
  });

  it("updates variant stock", async () => {
    const res = await http()
      .patch(`/products/variants/${ids.yellow42}`)
      .send({ stock: 0 })
      .expect(200);
    expect(res.body.stock).toBe(0);
  });

  it("returns the product with options and total stock", async () => {
    const res = await http().get("/products/slug/aw-boot-03-men").expect(200);
    expect(res.body.totalStock).toBe(15);
    expect(res.body.variants).toHaveLength(4);
    expect(
      res.body.options.map(
        (o: { attribute: { name: string }; values: { value: string }[] }) => [
          o.attribute.name,
          o.values.map((v) => v.value),
        ],
      ),
    ).toEqual([
      ["Color", ["Brown", "Yellow"]],
      ["Size", ["41", "42"]],
      ["Material", ["Leather"]],
    ]);
  });

  it("filters products", async () => {
    const count = async (query: Record<string, string>) =>
      (await http().get("/products").query(query).expect(200)).body.meta
        .total as number;

    expect(await count({})).toBe(1);
    expect(await count({ attributes: "color:brown,size:42" })).toBe(1); // case-insensitive
    expect(await count({ attributes: "color:Red" })).toBe(0);
    expect(await count({ attributes: "material:Leather" })).toBe(1);
    expect(
      await count({ attributeValueIds: `${ids.brown},${ids.leather}` }),
    ).toBe(1);
    expect(await count({ inStock: "true", gender: "Men" })).toBe(1);
    expect(await count({ gender: "Women" })).toBe(0);
    expect(await count({ search: "boo" })).toBe(1);
    expect(await count({ groupId: String(ids.group) })).toBe(1);
  });

  it("protects strict values and toggling the stock setting", async () => {
    expect(
      (await http().get(`/attribute-values/${ids.brown}/usage`).expect(200))
        .body,
    ).toEqual({
      products: 0,
      variants: 2,
    });
    await http().delete(`/attribute-values/${ids.brown}`).expect(409);
    await http().delete(`/attributes/${ids.color}`).expect(409);
    await http()
      .patch(`/attributes/${ids.color}`)
      .send({ isVariant: false })
      .expect(409);
  });

  it("detaches flexible values from products on delete", async () => {
    await http().delete(`/attribute-values/${ids.leather}`).expect(200);
    const res = await http().get(`/products/${ids.product}`).expect(200);
    expect(res.body.attributeValues).toEqual([]);
  });

  it("cascades variants when a product is deleted", async () => {
    await http().delete(`/products/${ids.product}`).expect(200);
    await http().get(`/products/${ids.product}`).expect(404);
    expect(
      (await http().get(`/attribute-values/${ids.brown}/usage`)).body,
    ).toEqual({ products: 0, variants: 0 });
    await http().delete(`/attribute-values/${ids.brown}`).expect(200); // now unused
  });
});
