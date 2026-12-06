import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { hash } from "bcryptjs";
import { randomBytes } from "node:crypto";
import { ILike, Repository, type FindOptionsWhere } from "typeorm";
import { CreateDealerApplicationDto } from "./dto/create-dealer-application.dto.js";
import { ListDealersQueryDto } from "./dto/list-dealers-query.dto.js";
import { Dealer } from "./entities/dealer.entity.js";

export interface ApproveDealerResult {
  dealer: Dealer;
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
      isBlocked: false,
      emailVerified: false,
      passwordHash: null,
      reviewedAt: null,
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

    dealer.status = "approved";
    dealer.isBlocked = false;
    dealer.emailVerified = true;
    dealer.passwordHash = await hash(temporaryPassword, 12);
    dealer.reviewedAt = new Date();

    const savedDealer = await this.dealersRepository.save(dealer);

    return { dealer: savedDealer, temporaryPassword };
  }

  async block(id: number): Promise<Dealer> {
    return this.setBlocked(id, true);
  }

  async unblock(id: number): Promise<Dealer> {
    return this.setBlocked(id, false);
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

  private async setBlocked(id: number, isBlocked: boolean): Promise<Dealer> {
    const dealer = await this.findOne(id);

    if (dealer.status !== "approved") {
      throw new BadRequestException(
        "Only approved dealers can be blocked or unblocked",
      );
    }

    dealer.isBlocked = isBlocked;
    return this.dealersRepository.save(dealer);
  }
}
