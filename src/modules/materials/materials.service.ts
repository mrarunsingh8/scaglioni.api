import { ConflictException, Injectable } from '@nestjs/common';
import { CreateMaterialDto } from './dto/create-material.dto.js';
import { UpdateMaterialDto } from './dto/update-material.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Material } from './entities/material.entity.js';
import { Repository } from 'typeorm';

@Injectable()
export class MaterialsService {

  constructor(@InjectRepository(Material) private materialRepository: Repository<Material>) {}

  async create(createMaterialDto: CreateMaterialDto): Promise<Material> {
    const existingMaterial = await this.materialRepository.findOne({ where: { name: createMaterialDto.name } });
    if (existingMaterial) {
      throw new ConflictException(`Material with name '${createMaterialDto.name}' already exists.`);
    }
    const material = this.materialRepository.create(createMaterialDto);
    return this.materialRepository.save(material);
  }

  async findAll(): Promise<Material[]> {
    return this.materialRepository.find();
  }

  async findOne(id: number): Promise<Material> {
    const material = await this.materialRepository.findOne({ where: { id } });
    if (!material) {
      throw new ConflictException(`Material with ID '${id}' not found.`);
    }
    return material;
  }

  async update(id: number, updateMaterialDto: UpdateMaterialDto): Promise<string> {
    const material = await this.materialRepository.findOne({ where: { id } });
    if (!material) {
      throw new ConflictException(`Material with ID '${id}' not found.`);
    }
    Object.assign(material, updateMaterialDto);
    await this.materialRepository.save(material);
    return `Material with ID '${id}' updated successfully.`;
  }

  async remove(id: number): Promise<string> {
    const material = await this.materialRepository.findOne({ where: { id } });
    if (!material) {
      throw new ConflictException(`Material with ID '${id}' not found.`);
    }
    await this.materialRepository.remove(material);
    return `Material with ID '${id}' removed successfully.`;
  }
}
