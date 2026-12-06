import { ConflictException, Injectable } from '@nestjs/common';
import { CreateColorDto } from './dto/create-color.dto.js';
import { UpdateColorDto } from './dto/update-color.dto.js';
import { InjectRepository } from '@nestjs/typeorm';
import { Color } from './entities/color.entity.js';
import { Repository } from 'typeorm';

@Injectable()
export class ColorsService {

  constructor( @InjectRepository(Color) private readonly colorRepository: Repository<Color> ) {}

  async create(createColorDto: CreateColorDto): Promise<Color> {
    const existingColor = await this.colorRepository.findOne({
      where: [
        { name: createColorDto.name },
        { hexCode: createColorDto.hexCode },
      ],
    });

    if (existingColor) {
      throw new ConflictException('Color with the same name or hex code already exists');
    }
    this.colorRepository.create(createColorDto);
    return this.colorRepository.save(createColorDto);
  }

  async findAll(): Promise<Color[]> {
    return this.colorRepository.find();
  }

  async findOne(id: number): Promise<Color | null> {
    return this.colorRepository.findOne({ where: { id } });
  }

  async update(id: number, updateColorDto: UpdateColorDto): Promise<string> {
    // check if the color exists then update it otherwise throw an error
    const color = await this.colorRepository.findOne({ where: { id } });
    if (!color) {
      throw new ConflictException(`Color with id ${id} not found`);
    }
    await this.colorRepository.update(id, updateColorDto);
    return `Color with id ${id} has been updated`;
  }

  async remove(id: number): Promise<string> {
    const color = await this.colorRepository.findOne({ where: { id } });
    if (!color) {
      throw new ConflictException(`Color with id ${id} not found`);
    }
    await this.colorRepository.delete(id);
    return `Color with id ${id} has been removed`;
  }
}
