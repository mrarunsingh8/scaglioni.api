import { ConflictException, NotFoundException } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { GroupService } from "../modules/group/group.service.js";
import { Group } from "../modules/group/entities/group.entity.js";
import {
  createMockRepository,
  type MockRepository,
} from "../../test/utils/mocks.js";
import { makeGroup } from "../../test/utils/fixtures.js";

describe("GroupService", () => {
  let service: GroupService;
  let repo: MockRepository;

  beforeEach(async () => {
    repo = createMockRepository();
    const module = await Test.createTestingModule({
      providers: [
        GroupService,
        { provide: getRepositoryToken(Group), useValue: repo },
      ],
    }).compile();
    service = module.get(GroupService);
  });

  describe("create", () => {
    it("creates a group", async () => {
      await expect(service.create({ title: "Hector" })).resolves.toMatchObject({
        title: "Hector",
      });
      expect(repo.save).toHaveBeenCalled();
    });

    it("throws Conflict for a duplicate title", async () => {
      repo.findOne.mockResolvedValueOnce(makeGroup({ title: "Hector" }));
      await expect(service.create({ title: "Hector" })).rejects.toThrow(
        ConflictException,
      );
      expect(repo.save).not.toHaveBeenCalled();
    });
  });

  it("findAll orders newest first", async () => {
    repo.find.mockResolvedValueOnce([makeGroup()]);
    await expect(service.findAll()).resolves.toHaveLength(1);
    expect(repo.find).toHaveBeenCalledWith({ order: { createdAt: "DESC" } });
  });

  describe("findOne", () => {
    it("returns the group", async () => {
      const group = makeGroup();
      repo.findOne.mockResolvedValueOnce(group);
      await expect(service.findOne(1)).resolves.toBe(group);
    });

    it("throws NotFound when missing", async () => {
      await expect(service.findOne(1)).rejects.toThrow(NotFoundException);
    });
  });

  describe("update", () => {
    it("updates the title", async () => {
      repo.findOne
        .mockResolvedValueOnce(makeGroup())
        .mockResolvedValueOnce(null);
      await expect(
        service.update(1, { title: "Jolly" }),
      ).resolves.toMatchObject({ id: 1, title: "Jolly" });
    });

    it("allows keeping its own title", async () => {
      repo.findOne
        .mockResolvedValueOnce(makeGroup())
        .mockResolvedValueOnce(makeGroup());
      await expect(service.update(1, { title: "Boot" })).resolves.toBeDefined();
    });

    it("throws Conflict when another group has the title", async () => {
      repo.findOne
        .mockResolvedValueOnce(makeGroup())
        .mockResolvedValueOnce(makeGroup({ id: 2, title: "Jolly" }));
      await expect(service.update(1, { title: "Jolly" })).rejects.toThrow(
        ConflictException,
      );
    });

    it("throws NotFound for an unknown group", async () => {
      await expect(service.update(9, { title: "X" })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("remove", () => {
    it("removes the group", async () => {
      const group = makeGroup();
      repo.findOne.mockResolvedValueOnce(group);
      await expect(service.remove(1)).resolves.toEqual({
        message: "Group deleted successfully",
      });
      expect(repo.remove).toHaveBeenCalledWith(group);
    });

    it("throws NotFound for an unknown group", async () => {
      await expect(service.remove(1)).rejects.toThrow(NotFoundException);
    });
  });
});
