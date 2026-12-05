import { vi, type Mock } from "vitest";

export type MockRepository = {
  find: Mock;
  findOne: Mock;
  findBy: Mock;
  exists: Mock;
  create: Mock;
  save: Mock;
  remove: Mock;
  update: Mock;
  delete: Mock;
  createQueryBuilder: Mock;
};

/** A TypeORM Repository mock: create() echoes its input, save() resolves its input. */
export function createMockRepository(): MockRepository {
  return {
    find: vi.fn().mockResolvedValue([]),
    findOne: vi.fn().mockResolvedValue(null),
    findBy: vi.fn().mockResolvedValue([]),
    exists: vi.fn().mockResolvedValue(false),
    create: vi.fn((entity: unknown) => ({ ...(entity as object) })),
    save: vi.fn((entity: unknown) => Promise.resolve(entity)),
    remove: vi.fn((entity: unknown) => Promise.resolve(entity)),
    update: vi.fn().mockResolvedValue({ affected: 1 }),
    delete: vi.fn().mockResolvedValue({ affected: 1 }),
    createQueryBuilder: vi.fn(),
  };
}

export type MockQueryBuilder = Record<
  | "leftJoinAndSelect"
  | "where"
  | "andWhere"
  | "orWhere"
  | "orderBy"
  | "addOrderBy"
  | "skip"
  | "take",
  Mock
> & { getMany: Mock; getManyAndCount: Mock };

/** Chainable SelectQueryBuilder mock; every builder method returns itself. */
export function createMockQueryBuilder(
  result: unknown[] = [],
  total = result.length,
) {
  const qb = {} as MockQueryBuilder;
  for (const method of [
    "leftJoinAndSelect",
    "where",
    "andWhere",
    "orWhere",
    "orderBy",
    "addOrderBy",
    "skip",
    "take",
  ] as const) {
    qb[method] = vi.fn(() => qb);
  }
  qb.getMany = vi.fn().mockResolvedValue(result);
  qb.getManyAndCount = vi.fn().mockResolvedValue([result, total]);
  return qb;
}

/** All SQL strings passed to andWhere(), for asserting which filters were applied. */
export function whereClauses(qb: MockQueryBuilder): string[] {
  return qb.andWhere.mock.calls.map((call) => String(call[0]));
}

/** All parameters passed to andWhere(), merged. */
export function whereParams(qb: MockQueryBuilder): Record<string, unknown> {
  return Object.assign(
    {},
    ...qb.andWhere.mock.calls.map(
      (call) => (call[1] as Record<string, unknown>) ?? {},
    ),
  );
}

export function createMockDataSource() {
  const manager = {
    save: vi.fn((_entity: unknown, data: unknown) => Promise.resolve(data)),
  };
  return {
    query: vi.fn(),
    manager,
    transaction: vi.fn((work: (m: typeof manager) => unknown) =>
      Promise.resolve(work(manager)),
    ),
  };
}
