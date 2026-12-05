import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { DataSource } from "typeorm";
import { AttributesService } from "./attributes.service.js";
import { Attribute } from "./entities/attribute.entity.js";
import { AttributeValue } from "./entities/attribute-value.entity.js";
import { AttributeDeletePolicyEnum } from "./enums/attribute.enums.js";
import { StatusEnum } from "../common/enums/StatusEnum.js";
import {
  createMockDataSource,
  createMockRepository,
  type MockRepository,
} from "../../test/utils/mocks.js";
import { color, makeValue, material, size } from "../../test/utils/fixtures.js";

describe("AttributesService", () => {
  let service: AttributesService;
  let attributeRepo: MockRepository;
  let valueRepo: MockRepository;
  let dataSource: ReturnType<typeof createMockDataSource>;

  /** Usage returned by the raw usage query */
  const mockUsage = (products: number, variants: number) =>
    dataSource.query.mockResolvedValueOnce([{ products, variants }]);

  beforeEach(async () => {
    attributeRepo = createMockRepository();
    valueRepo = createMockRepository();
    dataSource = createMockDataSource();

    const module = await Test.createTestingModule({
      providers: [
        AttributesService,
        { provide: getRepositoryToken(Attribute), useValue: attributeRepo },
        { provide: getRepositoryToken(AttributeValue), useValue: valueRepo },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get(AttributesService);
  });

  // ───────────────────────── create ─────────────────────────

  describe("create", () => {
    it("creates an attribute and generates the slug from the name", async () => {
      const result = await service.create({ name: "Heel Height" });

      expect(attributeRepo.create).toHaveBeenCalledWith({
        name: "Heel Height",
        slug: "heel-height",
      });
      expect(attributeRepo.save).toHaveBeenCalled();
      expect(result).toMatchObject({
        name: "Heel Height",
        slug: "heel-height",
      });
    });

    it("keeps an explicit slug", async () => {
      await service.create({ name: "Color", slug: "colour" });
      expect(attributeRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ slug: "colour" }),
      );
    });

    it("throws Conflict when the name or slug already exists", async () => {
      attributeRepo.findOne.mockResolvedValueOnce(color());

      await expect(service.create({ name: "Color" })).rejects.toThrow(
        ConflictException,
      );
      expect(attributeRepo.save).not.toHaveBeenCalled();
    });

    it("checks uniqueness of both name and slug", async () => {
      await service.create({ name: "Color" });
      expect(attributeRepo.findOne).toHaveBeenCalledWith({
        where: [{ name: "Color" }, { slug: "color" }],
      });
    });

    it("rejects a variant (stock) attribute with the detach policy", async () => {
      await expect(
        service.create({
          name: "Color",
          isVariant: true,
          deletePolicy: AttributeDeletePolicyEnum.DETACH,
        }),
      ).rejects.toThrow(BadRequestException);
      expect(attributeRepo.save).not.toHaveBeenCalled();
    });

    it("allows a non-variant attribute with the detach policy", async () => {
      await expect(
        service.create({
          name: "Material",
          deletePolicy: AttributeDeletePolicyEnum.DETACH,
        }),
      ).resolves.toBeDefined();
    });
  });

  // ───────────────────────── findAll ─────────────────────────

  describe("findAll", () => {
    it("returns attributes without values by default", async () => {
      attributeRepo.find.mockResolvedValueOnce([color(), size()]);

      const result = await service.findAll({});

      expect(result).toHaveLength(2);
      expect(attributeRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ where: {}, relations: {} }),
      );
    });

    it("loads values when withValues=true", async () => {
      await service.findAll({ withValues: true });
      expect(attributeRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ relations: { values: true } }),
      );
    });

    it("filters by status and isVariant (including isVariant=false)", async () => {
      await service.findAll({ status: StatusEnum.INACTIVE, isVariant: false });
      expect(attributeRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { status: StatusEnum.INACTIVE, isVariant: false },
        }),
      );
    });
  });

  // ───────────────────────── findOne ─────────────────────────

  describe("findOne", () => {
    it("returns the attribute with its values", async () => {
      const attr = color({ values: [makeValue(1, "Brown", color())] });
      attributeRepo.findOne.mockResolvedValueOnce(attr);

      await expect(service.findOne(1)).resolves.toBe(attr);
      expect(attributeRepo.findOne).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 1 },
          relations: { values: true },
        }),
      );
    });

    it("throws NotFound when missing", async () => {
      await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    });
  });

  // ───────────────────────── update ─────────────────────────

  describe("update", () => {
    it("updates fields and returns the reloaded attribute", async () => {
      const attr = material();
      attributeRepo.findOne.mockResolvedValue(attr);

      await service.update(3, { sortOrder: 5 });

      expect(attributeRepo.save).toHaveBeenCalledWith(
        expect.objectContaining({ id: 3, sortOrder: 5, slug: "material" }),
      );
    });

    it("does not save the values relation", async () => {
      attributeRepo.findOne.mockResolvedValue(
        color({ values: [makeValue(1, "Brown", color())] }),
      );
      await service.update(1, { sortOrder: 1 });
      expect(attributeRepo.save.mock.calls[0][0]).not.toHaveProperty("values");
    });

    it("throws Conflict when renaming to an existing name", async () => {
      attributeRepo.findOne
        .mockResolvedValueOnce(material()) // findOne(id)
        .mockResolvedValueOnce(color()); // uniqueness check

      await expect(service.update(3, { name: "Color" })).rejects.toThrow(
        ConflictException,
      );
    });

    it("skips the uniqueness check when name and slug are unchanged", async () => {
      attributeRepo.findOne.mockResolvedValue(material());
      await service.update(3, { name: "Material" });
      // only the findOne(id) calls, no uniqueness query with `where: [...]`
      expect(
        attributeRepo.findOne.mock.calls.some(([arg]) =>
          Array.isArray(arg.where),
        ),
      ).toBe(false);
    });

    it("rejects switching a variant attribute to detach", async () => {
      attributeRepo.findOne.mockResolvedValue(color());
      await expect(
        service.update(1, { deletePolicy: AttributeDeletePolicyEnum.DETACH }),
      ).rejects.toThrow(BadRequestException);
    });

    it("rejects making a detach attribute a variant without changing the policy", async () => {
      attributeRepo.findOne.mockResolvedValue(material());
      await expect(service.update(3, { isVariant: true })).rejects.toThrow(
        BadRequestException,
      );
    });

    it("blocks changing isVariant while its values are in use", async () => {
      attributeRepo.findOne.mockResolvedValue(
        color({ values: [makeValue(1, "Brown", color())] }),
      );
      mockUsage(0, 4);

      await expect(service.update(1, { isVariant: false })).rejects.toThrow(
        ConflictException,
      );
      expect(attributeRepo.save).not.toHaveBeenCalled();
    });

    it("allows changing isVariant when no values are in use", async () => {
      attributeRepo.findOne.mockResolvedValue(color({ values: [] }));
      await expect(
        service.update(1, { isVariant: false }),
      ).resolves.toBeDefined();
      expect(dataSource.query).not.toHaveBeenCalled(); // no values → no usage query
    });

    it("throws NotFound for an unknown id", async () => {
      await expect(service.update(99, { name: "X" })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  // ───────────────────────── remove ─────────────────────────

  describe("remove", () => {
    it("deletes an attribute whose values are unused", async () => {
      const attr = color({ values: [makeValue(1, "Brown", color())] });
      attributeRepo.findOne.mockResolvedValueOnce(attr);
      mockUsage(0, 0);

      await expect(service.remove(1)).resolves.toEqual({
        message: "Attribute deleted successfully",
      });
      expect(attributeRepo.remove).toHaveBeenCalledWith(attr);
    });

    it("blocks deleting a restrict attribute in use", async () => {
      const attr = size({
        isVariant: false,
        values: [makeValue(4, "42", size())],
      });
      attributeRepo.findOne.mockResolvedValueOnce(attr);
      mockUsage(2, 0);

      await expect(service.remove(2)).rejects.toThrow(ConflictException);
      expect(attributeRepo.remove).not.toHaveBeenCalled();
    });

    it("blocks deleting a variant attribute in use, whatever its policy", async () => {
      const attr = color({
        deletePolicy: AttributeDeletePolicyEnum.DETACH, // legacy/inconsistent data
        values: [makeValue(1, "Brown", color())],
      });
      attributeRepo.findOne.mockResolvedValueOnce(attr);
      mockUsage(0, 3);

      await expect(service.remove(1)).rejects.toThrow(ConflictException);
    });

    it("allows deleting a detach attribute in use", async () => {
      const attr = material({ values: [makeValue(6, "Leather", material())] });
      attributeRepo.findOne.mockResolvedValueOnce(attr);
      mockUsage(5, 0);

      await expect(service.remove(3)).resolves.toBeDefined();
      expect(attributeRepo.remove).toHaveBeenCalledWith(attr);
    });

    it("reports product and variant counts in the conflict message", async () => {
      attributeRepo.findOne.mockResolvedValueOnce(
        color({ values: [makeValue(1, "Brown", color())] }),
      );
      mockUsage(1, 3);

      await expect(service.remove(1)).rejects.toThrow(
        /1 product\(s\) and 3 variant\(s\)/,
      );
    });
  });

  // ───────────────────────── values ─────────────────────────

  describe("findValues", () => {
    it("returns the values of an existing attribute, sorted", async () => {
      attributeRepo.findOne.mockResolvedValueOnce(color());
      valueRepo.find.mockResolvedValueOnce([makeValue(1, "Brown", color())]);

      await expect(service.findValues(1)).resolves.toHaveLength(1);
      expect(valueRepo.find).toHaveBeenCalledWith({
        where: { attributeId: 1 },
        order: { sortOrder: "ASC", value: "ASC" },
      });
    });

    it("throws NotFound for an unknown attribute", async () => {
      await expect(service.findValues(99)).rejects.toThrow(NotFoundException);
      expect(valueRepo.find).not.toHaveBeenCalled();
    });
  });

  describe("createValue", () => {
    it("adds a value to the attribute", async () => {
      const attr = color();
      attributeRepo.findOne.mockResolvedValueOnce(attr);

      const result = await service.createValue(1, {
        value: "Brown",
        hexCode: "#6B4226",
      });

      expect(valueRepo.create).toHaveBeenCalledWith({
        value: "Brown",
        hexCode: "#6B4226",
        attributeId: 1,
        attribute: attr,
      });
      expect(result).toMatchObject({ value: "Brown", attributeId: 1 });
    });

    it("throws NotFound for an unknown attribute", async () => {
      await expect(service.createValue(99, { value: "Brown" })).rejects.toThrow(
        NotFoundException,
      );
    });

    it("throws Conflict for a duplicate value within the same attribute", async () => {
      attributeRepo.findOne.mockResolvedValueOnce(color());
      valueRepo.findOne.mockResolvedValueOnce(makeValue(1, "Brown", color()));

      await expect(service.createValue(1, { value: "Brown" })).rejects.toThrow(
        ConflictException,
      );
      expect(valueRepo.findOne).toHaveBeenCalledWith({
        where: { attributeId: 1, value: "Brown" },
      });
      expect(valueRepo.save).not.toHaveBeenCalled();
    });
  });

  describe("findValue", () => {
    it("returns the value with its attribute", async () => {
      const value = makeValue(1, "Brown", color());
      valueRepo.findOne.mockResolvedValueOnce(value);
      await expect(service.findValue(1)).resolves.toBe(value);
    });

    it("throws NotFound when missing", async () => {
      await expect(service.findValue(99)).rejects.toThrow(NotFoundException);
    });
  });

  describe("updateValue", () => {
    it("updates the value", async () => {
      valueRepo.findOne.mockResolvedValueOnce(makeValue(1, "Brown", color()));

      const result = await service.updateValue(1, {
        hexCode: "#000000",
        status: StatusEnum.INACTIVE,
      });

      expect(result).toMatchObject({
        value: "Brown",
        hexCode: "#000000",
        status: StatusEnum.INACTIVE,
      });
    });

    it("throws Conflict when renaming to an existing value of the same attribute", async () => {
      valueRepo.findOne
        .mockResolvedValueOnce(makeValue(1, "Brown", color()))
        .mockResolvedValueOnce(makeValue(2, "Black", color()));

      await expect(service.updateValue(1, { value: "Black" })).rejects.toThrow(
        ConflictException,
      );
    });

    it('allows "renaming" to the same value', async () => {
      valueRepo.findOne.mockResolvedValueOnce(makeValue(1, "Brown", color()));
      await expect(
        service.updateValue(1, { value: "Brown" }),
      ).resolves.toBeDefined();
      expect(valueRepo.findOne).toHaveBeenCalledTimes(1);
    });

    it("throws NotFound for an unknown value", async () => {
      await expect(service.updateValue(99, { value: "X" })).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe("removeValue", () => {
    it("deletes an unused value", async () => {
      const value = makeValue(4, "42", size());
      valueRepo.findOne.mockResolvedValueOnce(value);
      mockUsage(0, 0);

      await expect(service.removeValue(4)).resolves.toEqual({
        message: "Attribute value deleted successfully",
      });
      expect(valueRepo.remove).toHaveBeenCalledWith(value);
    });

    it("blocks deleting a variant value in use", async () => {
      valueRepo.findOne.mockResolvedValueOnce(makeValue(1, "Brown", color()));
      mockUsage(0, 3);

      await expect(service.removeValue(1)).rejects.toThrow(
        /Cannot delete Color "Brown"/,
      );
      expect(valueRepo.remove).not.toHaveBeenCalled();
    });

    it("blocks deleting a restrict value in use", async () => {
      const attr = material({
        deletePolicy: AttributeDeletePolicyEnum.RESTRICT,
      });
      valueRepo.findOne.mockResolvedValueOnce(makeValue(6, "Leather", attr));
      mockUsage(2, 0);

      await expect(service.removeValue(6)).rejects.toThrow(ConflictException);
    });

    it("allows deleting a detach value in use", async () => {
      valueRepo.findOne.mockResolvedValueOnce(
        makeValue(6, "Leather", material()),
      );
      mockUsage(2, 0);

      await expect(service.removeValue(6)).resolves.toBeDefined();
      expect(valueRepo.remove).toHaveBeenCalled();
    });
  });

  // ───────────────────────── usage ─────────────────────────

  describe("getUsage", () => {
    it("returns zeros without querying when there are no ids", async () => {
      await expect(service.getUsage([])).resolves.toEqual({
        products: 0,
        variants: 0,
      });
      expect(dataSource.query).not.toHaveBeenCalled();
    });

    it("counts products and variants using the values", async () => {
      mockUsage(2, 5);
      await expect(service.getUsage([1, 2])).resolves.toEqual({
        products: 2,
        variants: 5,
      });
      expect(dataSource.query).toHaveBeenCalledWith(
        expect.stringContaining("product_attribute_values"),
        [[1, 2]],
      );
    });
  });
});
