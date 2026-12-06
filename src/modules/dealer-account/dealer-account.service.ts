import { Injectable, NotFoundException } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import {
  toDealerProfile,
  type DealerProfile,
} from "../dealers/dealer-profile.mapper.js";
import { Dealer } from "../dealers/entities/dealer.entity.js";
import { CreateDealerAddressDto } from "./dto/create-dealer-address.dto.js";
import { UpdateDealerAddressDto } from "./dto/update-dealer-address.dto.js";
import { UpdateDealerProfileDto } from "./dto/update-dealer-profile.dto.js";
import { DealerAddress } from "./entities/dealer-address.entity.js";

@Injectable()
export class DealerAccountService {
  constructor(
    @InjectRepository(Dealer)
    private readonly dealersRepository: Repository<Dealer>,
    @InjectRepository(DealerAddress)
    private readonly addressesRepository: Repository<DealerAddress>,
  ) {}

  async getProfile(dealerId: number): Promise<DealerProfile> {
    const dealer = await this.findDealer(dealerId);
    return toDealerProfile(dealer);
  }

  async updateProfile(
    dealerId: number,
    dto: UpdateDealerProfileDto,
  ): Promise<DealerProfile> {
    const dealer = await this.findDealer(dealerId);

    if (dto.companyName !== undefined) {
      dealer.companyName = dto.companyName.trim();
    }
    if (dto.contactPerson !== undefined) {
      dealer.contactPerson = dto.contactPerson.trim();
    }
    if (dto.telephone !== undefined) {
      dealer.telephone = dto.telephone.trim();
    }
    if (dto.country !== undefined) {
      dealer.country = dto.country.trim();
    }
    if (dto.billingAddress !== undefined) {
      dealer.billingAddress = dto.billingAddress.trim();
    }
    if (dto.shopDescription !== undefined) {
      dealer.shopDescription = dto.shopDescription.trim() || null;
    }

    const saved = await this.dealersRepository.save(dealer);
    return toDealerProfile(saved);
  }

  listAddresses(dealerId: number): Promise<DealerAddress[]> {
    return this.addressesRepository.find({
      where: { dealerId },
      order: { isDefault: "DESC", createdAt: "ASC" },
    });
  }

  async createAddress(
    dealerId: number,
    dto: CreateDealerAddressDto,
  ): Promise<DealerAddress> {
    if (dto.isDefault) {
      await this.addressesRepository.update(
        { dealerId, isDefault: true },
        { isDefault: false },
      );
    }

    const address = this.addressesRepository.create({
      dealerId,
      label: dto.label?.trim() || "Shipping",
      contactName: dto.contactName.trim(),
      street: dto.street.trim(),
      city: dto.city.trim(),
      postalCode: dto.postalCode.trim(),
      country: dto.country.trim(),
      isDefault: dto.isDefault ?? false,
    });

    return this.addressesRepository.save(address);
  }

  async updateAddress(
    dealerId: number,
    id: number,
    dto: UpdateDealerAddressDto,
  ): Promise<DealerAddress> {
    const address = await this.findAddress(dealerId, id);

    if (dto.isDefault) {
      await this.addressesRepository.update(
        { dealerId, isDefault: true },
        { isDefault: false },
      );
    }

    if (dto.label !== undefined) address.label = dto.label.trim() || "Shipping";
    if (dto.contactName !== undefined) {
      address.contactName = dto.contactName.trim();
    }
    if (dto.street !== undefined) address.street = dto.street.trim();
    if (dto.city !== undefined) address.city = dto.city.trim();
    if (dto.postalCode !== undefined) {
      address.postalCode = dto.postalCode.trim();
    }
    if (dto.country !== undefined) address.country = dto.country.trim();
    if (dto.isDefault !== undefined) address.isDefault = dto.isDefault;

    return this.addressesRepository.save(address);
  }

  async deleteAddress(
    dealerId: number,
    id: number,
  ): Promise<{ message: string }> {
    const address = await this.findAddress(dealerId, id);
    await this.addressesRepository.remove(address);
    return { message: "Address deleted successfully" };
  }

  private async findDealer(dealerId: number): Promise<Dealer> {
    const dealer = await this.dealersRepository.findOne({
      where: { id: dealerId },
    });

    if (!dealer) {
      throw new NotFoundException("Dealer account not found");
    }

    return dealer;
  }

  private async findAddress(
    dealerId: number,
    id: number,
  ): Promise<DealerAddress> {
    const address = await this.addressesRepository.findOne({
      where: { id, dealerId },
    });

    if (!address) {
      throw new NotFoundException("Address not found");
    }

    return address;
  }
}
