import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { hash } from "bcryptjs";
import { randomBytes } from "node:crypto";
import {
  DataSource,
  ILike,
  Repository,
  type FindOptionsWhere,
} from "typeorm";
import { Customer } from "../customers/entities/customer.entity.js";
import { CreateDealerApplicationDto } from "./dto/create-dealer-application.dto.js";
import { ListDealersQueryDto } from "./dto/list-dealers-query.dto.js";
import { Dealer } from "./entities/dealer.entity.js";

export interface DealerCustomerSummary {
  id: number;
  name: string;
  email: string;
  emailVerified: boolean;
}

export interface ApproveDealerResult {
  dealer: Dealer;
  customer: DealerCustomerSummary;
  temporaryPassword: string;
}

function countryLabel(value: string): string {
  return value
    .trim()
    .split(/[-\s]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(" ");
}

@Injectable()
export class DealersService {
  constructor(
    @InjectRepository(Dealer)
    private readonly dealersRepository: Repository<Dealer>,
    private readonly dataSource: DataSource,
  ) {}

  async createApplication(dto: CreateDealerApplicationDto): Promise<Dealer> {
    const email = dto.email;
    const existing = await this.dealersRepository.findOne({
      where: [
        { email, status: "pending" },
        { email, status: "approved" },
      ],
    });

    if (existing) {
      throw new ConflictException(
        "An application with this email is already pending or approved",
      );
    }

    const dealer = this.dealersRepository.create({
      companyName: dto.companyName.trim(),
      vatNumber: dto.vatNumber.trim(),
      contactPerson: dto.contactPerson.trim(),
      email,
      telephone: dto.telephone.trim(),
      country: countryLabel(dto.country),
      billingAddress: dto.billingAddress.trim(),
      shopDescription: dto.shopDescription?.trim() || null,
      status: "pending",
      reviewedAt: null,
      customerId: null,
    });

    return this.dealersRepository.save(dealer);
  }

  findAll(query: ListDealersQueryDto): Promise<Dealer[]> {
    const baseWhere: FindOptionsWhere<Dealer> = {};

    if (query.status) {
      baseWhere.status = query.status;
    }

    if (query.country) {
      baseWhere.country = ILike(query.country);
    }

    const search = query.search?.trim();

    if (!search) {
      return this.dealersRepository.find({
        where: baseWhere,
        order: { createdAt: "DESC" },
      });
    }

    const pattern = `%${search}%`;

    return this.dealersRepository.find({
      where: [
        { ...baseWhere, companyName: ILike(pattern) },
        { ...baseWhere, contactPerson: ILike(pattern) },
        { ...baseWhere, email: ILike(pattern) },
        { ...baseWhere, vatNumber: ILike(pattern) },
      ],
      order: { createdAt: "DESC" },
    });
  }

  async findOne(id: number): Promise<Dealer> {
    const dealer = await this.dealersRepository.findOne({ where: { id } });

    if (!dealer) {
      throw new NotFoundException("Dealer application not found");
    }

    return dealer;
  }

  async approve(id: number): Promise<ApproveDealerResult> {
    const dealer = await this.findOne(id);

    if (dealer.status !== "pending") {
      throw new BadRequestException(
        "Only pending dealer applications can be approved",
      );
    }

    const temporaryPassword = randomBytes(9).toString("base64url");
    const passwordHash = await hash(temporaryPassword, 12);

    return this.dataSource.transaction(async (manager) => {
      const dealersRepository = manager.getRepository(Dealer);
      const customersRepository = manager.getRepository(Customer);

      const existingCustomer = await customersRepository.findOne({
        where: { email: dealer.email },
      });

      if (existingCustomer) {
        throw new ConflictException(
          "A customer with this email already exists",
        );
      }

      const customer = customersRepository.create({
        name: dealer.companyName,
        email: dealer.email,
        passwordHash,
        emailVerified: true,
      });
      const savedCustomer = await customersRepository.save(customer);

      dealer.status = "approved";
      dealer.reviewedAt = new Date();
      dealer.customerId = savedCustomer.id;
      await dealersRepository.save(dealer);

      return {
        dealer,
        customer: {
          id: savedCustomer.id,
          name: savedCustomer.name,
          email: savedCustomer.email,
          emailVerified: savedCustomer.emailVerified,
        },
        temporaryPassword,
      };
    });
  }

  async reject(id: number): Promise<Dealer> {
    const dealer = await this.findOne(id);

    if (dealer.status !== "pending") {
      throw new BadRequestException(
        "Only pending dealer applications can be rejected",
      );
    }

    dealer.status = "rejected";
    dealer.reviewedAt = new Date();

    return this.dealersRepository.save(dealer);
  }
}
