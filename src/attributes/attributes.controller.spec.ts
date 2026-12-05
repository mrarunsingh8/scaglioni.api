import type { INestApplication } from "@nestjs/common";
import { ConflictException } from "@nestjs/common";
import request from "supertest";
import { vi } from "vitest";
import { AttributesController } from "./attributes.controller.js";
import { AttributeValuesController } from "./attribute-values.controller.js";
import { AttributesService } from "./attributes.service.js";
import { createHttpApp } from "../../test/utils/http.js";

describe("Attributes & attribute values controllers (HTTP)", () => {
  let app: INestApplication;
  const service = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    findValues: vi.fn(),
    createValue: vi.fn(),
    findValue: vi.fn(),
    updateValue: vi.fn(),
    removeValue: vi.fn(),
    getUsage: vi.fn(),
  };
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createHttpApp(
      [AttributesController, AttributeValuesController],
      [{ provide: AttributesService, useValue: service }],
    );
  });
  afterAll(() => app.close());
  beforeEach(() => {
    Object.values(service).forEach((fn) =>
      fn.mockReset().mockResolvedValue({ ok: true }),
    );
  });

  describe("/attributes", () => {
    it("POST creates an attribute", async () => {
      const body = {
        name: "Color",
        isVariant: true,
        displayType: "color_swatch",
      };
      await http().post("/attributes").send(body).expect(201);
      expect(service.create).toHaveBeenCalledWith(body);
    });

    it("POST returns 400 for an invalid body", async () => {
      await http()
        .post("/attributes")
        .send({ name: "Color", deletePolicy: "soft" })
        .expect(400);
      expect(service.create).not.toHaveBeenCalled();
    });

    it("GET lists attributes with parsed query flags", async () => {
      await http()
        .get("/attributes?withValues=true&isVariant=false")
        .expect(200);
      expect(service.findAll).toHaveBeenCalledWith({
        withValues: true,
        isVariant: false,
      });
    });

    it("GET /:id", async () => {
      await http().get("/attributes/2").expect(200);
      expect(service.findOne).toHaveBeenCalledWith(2);
    });

    it("GET /:id returns 400 for a non-numeric id", async () => {
      await http().get("/attributes/color").expect(400);
    });

    it("PATCH /:id", async () => {
      await http().patch("/attributes/2").send({ sortOrder: 4 }).expect(200);
      expect(service.update).toHaveBeenCalledWith(2, { sortOrder: 4 });
    });

    it("DELETE /:id returns the service conflict as 409", async () => {
      service.remove.mockRejectedValueOnce(new ConflictException("in use"));
      await http().delete("/attributes/2").expect(409);
    });

    it("GET /:id/values", async () => {
      await http().get("/attributes/2/values").expect(200);
      expect(service.findValues).toHaveBeenCalledWith(2);
    });

    it("POST /:id/values", async () => {
      await http()
        .post("/attributes/1/values")
        .send({ value: "Brown", hexCode: "#6B4226" })
        .expect(201);
      expect(service.createValue).toHaveBeenCalledWith(1, {
        value: "Brown",
        hexCode: "#6B4226",
      });
    });

    it("POST /:id/values validates the hex code", async () => {
      await http()
        .post("/attributes/1/values")
        .send({ value: "Brown", hexCode: "brown" })
        .expect(400);
    });
  });

  describe("/attribute-values", () => {
    it("GET /:id", async () => {
      await http().get("/attribute-values/5").expect(200);
      expect(service.findValue).toHaveBeenCalledWith(5);
    });

    it("GET /:id/usage checks the value exists, then returns usage", async () => {
      service.getUsage.mockResolvedValueOnce({ products: 1, variants: 2 });
      await http()
        .get("/attribute-values/5/usage")
        .expect(200, { products: 1, variants: 2 });
      expect(service.findValue).toHaveBeenCalledWith(5);
      expect(service.getUsage).toHaveBeenCalledWith([5]);
    });

    it("PATCH /:id", async () => {
      await http()
        .patch("/attribute-values/5")
        .send({ status: "Inactive" })
        .expect(200);
      expect(service.updateValue).toHaveBeenCalledWith(5, {
        status: "Inactive",
      });
    });

    it("DELETE /:id", async () => {
      await http().delete("/attribute-values/5").expect(200);
      expect(service.removeValue).toHaveBeenCalledWith(5);
    });
  });
});
