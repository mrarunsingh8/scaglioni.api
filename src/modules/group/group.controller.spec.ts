import { Test, TestingModule } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { GroupController } from "./group.controller.js";
import { GroupService } from "./group.service.js";
import { Group } from "./entities/group.entity.js";

describe("GroupController", () => {
  let controller: GroupController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GroupController],
      providers: [
        GroupService,
        {
          provide: getRepositoryToken(Group),
          useValue: {},
        },
      ],
    }).compile();

    controller = module.get<GroupController>(GroupController);
  });

  it("should be defined", () => {
    expect(controller).toBeDefined();
  });
});
