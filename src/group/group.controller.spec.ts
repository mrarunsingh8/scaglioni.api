import type { INestApplication } from "@nestjs/common";
import request from "supertest";
import { vi } from "vitest";
import { GroupController } from "../modules/group/group.controller.js"; 
import { GroupService } from "../modules/group/group.service.js"; 
import { createHttpApp } from "../../test/utils/http.js";

describe("GroupController (HTTP)", () => {
  let app: INestApplication;
  const service = {
    create: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
  };
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createHttpApp(
      [GroupController],
      [{ provide: GroupService, useValue: service }],
    );
  });
  afterAll(() => app.close());
  beforeEach(() => {
    Object.values(service).forEach((fn) =>
      fn.mockReset().mockResolvedValue({ ok: true }),
    );
  });

  it("POST /group creates a group", async () => {
    await http().post("/group").send({ title: "Hector" }).expect(201);
    expect(service.create).toHaveBeenCalledWith({ title: "Hector" });
  });

  it("POST /group validates the title", async () => {
    await http().post("/group").send({ title: "" }).expect(400);
    await http()
      .post("/group")
      .send({ title: "x".repeat(151) })
      .expect(400);
    expect(service.create).not.toHaveBeenCalled();
  });

  it("GET /group", async () => {
    await http().get("/group").expect(200);
    expect(service.findAll).toHaveBeenCalled();
  });

  it("GET /group/:id", async () => {
    await http().get("/group/3").expect(200);
    expect(service.findOne).toHaveBeenCalledWith(3);
  });

  it("PATCH /group/:id", async () => {
    await http().patch("/group/3").send({ title: "Jolly" }).expect(200);
    expect(service.update).toHaveBeenCalledWith(3, { title: "Jolly" });
  });

  it("DELETE /group/:id", async () => {
    await http().delete("/group/3").expect(200);
    expect(service.remove).toHaveBeenCalledWith(3);
  });
});
