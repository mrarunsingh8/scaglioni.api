import { ConflictException, Injectable } from '@nestjs/common';
import { CreateSizeDto } from './dto/create-size.dto.js';
import { UpdateSizeDto } from './dto/update-size.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Size } from './entities/size.entity.js';
import { Repository } from 'typeorm';

@Injectable()
export class SizesService {

  constructor(@InjectRepository(Size) private readonly sizeRepository: Repository<Size>) {}

  async create(createSizeDto: CreateSizeDto): Promise<Size> {
    const existingSize = await this.sizeRepository.findOne({ where: { name: createSizeDto.name } });
    if (existingSize) {
      throw new ConflictException(`Size with name ${createSizeDto.name} already exists`);
    }
    const newSize = this.sizeRepository.create(createSizeDto);
    return this.sizeRepository.save(newSize);
  }

  async findAll(): Promise<Size[]> {
    return this.sizeRepository.find();
  }

  async findOne(id: number): Promise<Size> {
    const size = await this.sizeRepository.findOne({ where: { id } });
    if (!size) {
      throw new ConflictException(`Size with ID ${id} not found`);
    }
    return size;
  }

  async update(id: number, updateSizeDto: UpdateSizeDto): Promise<string> {
    const size = await this.sizeRepository.findOne({ where: { id } });
    if (!size) {
      throw new ConflictException(`Size with id ${id} not found`);
    }
    await this.sizeRepository.update(id, updateSizeDto);
    return `Size with id ${id} has been updated`;
  }

  async remove(id: number): Promise<string> {
    const size = await this.sizeRepository.findOne({ where: { id } });
    if (!size) {
      throw new ConflictException(`Size with id ${id} not found`);
    }
    await this.sizeRepository.remove(size);
    return `Size with id ${id} has been removed`;
  }
}
