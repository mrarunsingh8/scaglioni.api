import type { INestApplication } from "@nestjs/common";
import { NotFoundException } from "@nestjs/common";
import request from "supertest";
import { vi } from "vitest";
import { ProductsController } from "./products.controller.js";
import { ProductsService } from "./products.service.js";
import { createHttpApp } from "../../test/utils/http.js";

describe("ProductsController (HTTP)", () => {
  let app: INestApplication;
  const service = {
    create: vi.fn(),
    findAll: vi.fn(),
    findBySlug: vi.fn(),
    findRelated: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    findVariants: vi.fn(),
    createVariant: vi.fn(),
    generateVariants: vi.fn(),
    updateVariant: vi.fn(),
    removeVariant: vi.fn(),
  };
  const http = () => request(app.getHttpServer());
  const product = {
    articleNum: "03",
    title: "Boot",
    type: "Boot",
    gender: "Men",
    season: "AW",
    year: 2026,
  };

  beforeAll(async () => {
    app = await createHttpApp(
      [ProductsController],
      [{ provide: ProductsService, useValue: service }],
    );
  });
  afterAll(() => app.close());
  beforeEach(() => {
    Object.values(service).forEach((fn) =>
      fn.mockReset().mockResolvedValue({ ok: true }),
    );
  });

  describe("POST /products", () => {
    it("creates a product", async () => {
      await http().post("/products").send(product).expect(201, { ok: true });
      expect(service.create).toHaveBeenCalledWith(
        expect.objectContaining(product),
      );
    });

    it("returns 400 for an invalid body without calling the service", async () => {
      const res = await http()
        .post("/products")
        .send({ title: "Boot" })
        .expect(400);
      expect(res.body.message).toEqual(
        expect.arrayContaining([expect.stringMatching(/^articleNum/)]),
      );
      expect(service.create).not.toHaveBeenCalled();
    });

    it("returns 400 for unknown fields", async () => {
      await http()
        .post("/products")
        .send({ ...product, hacker: true })
        .expect(400);
    });
  });

  describe("GET /products", () => {
    it("passes the transformed query with defaults", async () => {
      await http().get("/products?gender=Women").expect(200);
      expect(service.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          gender: "Women",
          page: 1,
          limit: 24,
          sort: "featured",
        }),
      );
    });

    it("parses filters", async () => {
      await http()
        .get("/products")
        .query({
          attributes: "color:Black,size:42",
          attributeValueIds: "3,12",
          inStock: "true",
          page: "2",
        })
        .expect(200);
      expect(service.findAll).toHaveBeenCalledWith(
        expect.objectContaining({
          attributes: "color:Black,size:42",
          attributeValueIds: [3, 12],
          inStock: true,
          page: 2,
        }),
      );
    });

    it("returns 400 for an invalid filter", async () => {
      await http().get("/products?limit=500").expect(400);
      await http().get("/products?attributes=color").expect(400);
      expect(service.findAll).not.toHaveBeenCalled();
    });
  });

  describe("single product routes", () => {
    it("GET /products/slug/:slug", async () => {
      await http().get("/products/slug/aw-boot-03-men").expect(200);
      expect(service.findBySlug).toHaveBeenCalledWith("aw-boot-03-men");
    });

    it("GET /products/:id parses the id", async () => {
      await http().get("/products/7").expect(200);
      expect(service.findOne).toHaveBeenCalledWith(7);
    });

    it("GET /products/:id returns 400 for a non-numeric id", async () => {
      await http().get("/products/abc").expect(400);
      expect(service.findOne).not.toHaveBeenCalled();
    });

    it("passes service 404s through", async () => {
      service.findOne.mockRejectedValueOnce(
        new NotFoundException("Product not found"),
      );
      const res = await http().get("/products/99").expect(404);
      expect(res.body.message).toBe("Product not found");
    });

    it("GET /products/:id/related", async () => {
      await http().get("/products/7/related").expect(200);
      expect(service.findRelated).toHaveBeenCalledWith(7);
    });

    it("PATCH /products/:id", async () => {
      await http().patch("/products/7").send({ title: "New" }).expect(200);
      expect(service.update).toHaveBeenCalledWith(7, { title: "New" });
    });

    it("PATCH /products/:id validates the body", async () => {
      await http().patch("/products/7").send({ gender: "Kids" }).expect(400);
    });

    it("DELETE /products/:id", async () => {
      await http().delete("/products/7").expect(200);
      expect(service.remove).toHaveBeenCalledWith(7);
    });
  });

  describe("variant routes", () => {
    it("GET /products/:id/variants", async () => {
      await http().get("/products/7/variants").expect(200);
      expect(service.findVariants).toHaveBeenCalledWith(7);
    });

    it("POST /products/:id/variants", async () => {
      await http()
        .post("/products/7/variants")
        .send({ attributeValueIds: [1, 4], stock: 3 })
        .expect(201);
      expect(service.createVariant).toHaveBeenCalledWith(7, {
        attributeValueIds: [1, 4],
        stock: 3,
      });
    });

    it("POST /products/:id/variants validates the body", async () => {
      await http()
        .post("/products/7/variants")
        .send({ attributeValueIds: [] })
        .expect(400);
    });

    it("POST /products/:id/variants/generate", async () => {
      await http()
        .post("/products/7/variants/generate")
        .send({ attributeValueIds: [1, 2, 3], stock: 5 })
        .expect(201);
      expect(service.generateVariants).toHaveBeenCalledWith(7, {
        attributeValueIds: [1, 2, 3],
        stock: 5,
      });
    });

    it("PATCH /products/variants/:variantId (not confused with /products/:id)", async () => {
      await http()
        .patch("/products/variants/12")
        .send({ stock: 9 })
        .expect(200);
      expect(service.updateVariant).toHaveBeenCalledWith(12, { stock: 9 });
      expect(service.update).not.toHaveBeenCalled();
    });

    it("PATCH /products/variants/:variantId rejects changing the combination", async () => {
      await http()
        .patch("/products/variants/12")
        .send({ attributeValueIds: [1] })
        .expect(400);
    });

    it("DELETE /products/variants/:variantId", async () => {
      await http().delete("/products/variants/12").expect(200);
      expect(service.removeVariant).toHaveBeenCalledWith(12);
      expect(service.remove).not.toHaveBeenCalled();
    });
  });
});
