import { BadRequestException, ConflictException } from "@nestjs/common";
import type { DataSource, Repository } from "typeorm";
import { Customer } from "../customers/entities/customer.entity.js";
import { DealersService } from "./dealers.service.js";
import { Dealer } from "./entities/dealer.entity.js";

function makeDealer(overrides: Partial<Dealer> = {}): Dealer {
  return Object.assign(new Dealer(), {
    id: 1,
    companyName: "Calzature Bellini",
    vatNumber: "IT09876543210",
    contactPerson: "Marco Bellini",
    email: "marco@calzaturebellini.it",
    telephone: "+39 02 5550 1234",
    country: "Italy",
    billingAddress: "Via Torino 18, Milano",
    shopDescription: "Family-run boutique in Milan.",
    status: "pending",
    reviewedAt: null,
    customerId: null,
    createdAt: new Date("2026-12-02T10:00:00.000Z"),
    updatedAt: new Date("2026-12-02T10:00:00.000Z"),
    ...overrides,
  });
}

describe("DealersService", () => {
  let dealersRepository: {
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let customersRepository: {
    findOne: ReturnType<typeof vi.fn>;
    create: ReturnType<typeof vi.fn>;
    save: ReturnType<typeof vi.fn>;
  };
  let dataSource: { transaction: ReturnType<typeof vi.fn> };
  let service: DealersService;

  beforeEach(() => {
    dealersRepository = {
      findOne: vi.fn(),
      create: vi.fn((value) => ({ ...value })),
      save: vi.fn(async (value) => value),
    };
    customersRepository = {
      findOne: vi.fn(),
      create: vi.fn((value) => ({ ...value })),
      save: vi.fn(async (value) => ({ ...value, id: 9 })),
    };

    const manager = {
      getRepository: vi.fn((entity: unknown) =>
        entity === Customer ? customersRepository : dealersRepository,
      ),
    };

    dataSource = {
      transaction: vi.fn(async (callback: (manager: unknown) => unknown) =>
        callback(manager),
      ),
    };

    service = new DealersService(
      dealersRepository as unknown as Repository<Dealer>,
      dataSource as unknown as DataSource,
    );
  });

  it("creates a pending application and normalizes the country", async () => {
    dealersRepository.findOne.mockResolvedValue(null);

    const result = await service.createApplication({
      companyName: "Calzature Bellini",
      vatNumber: "IT09876543210",
      contactPerson: "Marco Bellini",
      email: "marco@calzaturebellini.it",
      telephone: "+39 02 5550 1234",
      country: "united-kingdom",
      billingAddress: "45 Oxford Street, London",
      shopDescription: "A boutique in London.",
    });

    expect(result.status).toBe("pending");
    expect(result.country).toBe("United Kingdom");
    expect(dealersRepository.save).toHaveBeenCalled();
  });

  it("rejects a duplicate pending/approved email", async () => {
    dealersRepository.findOne.mockResolvedValue(makeDealer());

    await expect(
      service.createApplication({
        companyName: "Calzature Bellini",
        vatNumber: "IT09876543210",
        contactPerson: "Marco Bellini",
        email: "marco@calzaturebellini.it",
        telephone: "+39 02 5550 1234",
        country: "Italy",
        billingAddress: "Via Torino 18, Milano",
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("approves a pending dealer and creates a customer", async () => {
    dealersRepository.findOne.mockResolvedValue(makeDealer());
    customersRepository.findOne.mockResolvedValue(null);

    const result = await service.approve(1);

    expect(result.dealer.status).toBe("approved");
    expect(result.dealer.customerId).toBe(9);
    expect(result.customer).toEqual({
      id: 9,
      name: "Calzature Bellini",
      email: "marco@calzaturebellini.it",
      emailVerified: true,
    });
    expect(result.temporaryPassword).toHaveLength(12);
    expect(customersRepository.save).toHaveBeenCalled();
  });

  it("rejects a non-pending dealer", async () => {
    dealersRepository.findOne.mockResolvedValue(
      makeDealer({ status: "approved" }),
    );

    await expect(service.approve(1)).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it("rejects a pending application", async () => {
    dealersRepository.findOne.mockResolvedValue(makeDealer());

    const result = await service.reject(1);

    expect(result.status).toBe("rejected");
    expect(result.reviewedAt).toBeInstanceOf(Date);
    expect(dealersRepository.save).toHaveBeenCalled();
  });
});
