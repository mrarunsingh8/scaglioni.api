import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { AddProductColorDto } from './dto/product-color.dto.js';
import type { ProductColor } from './entities/product-color.entity.js';
import { ProductColorsService } from './product-colors.service.js';

@ApiTags('Product colors')
@Controller('admin/products/:productId/colors')
@UseGuards(JwtAuthGuard)
export class ProductColorsController {
  constructor(private readonly colorsService: ProductColorsService) {}

  @Get()
  findAll(
    @Param('productId', ParseIntPipe) productId: number,
  ): Promise<ProductColor[]> {
    return this.colorsService.findAll(productId);
  }

  @Post()
  add(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() dto: AddProductColorDto,
  ): Promise<ProductColor> {
    return this.colorsService.add(productId, dto);
  }

  @Delete(':colorId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('colorId', ParseIntPipe) colorId: number,
  ): Promise<void> {
    return this.colorsService.remove(productId, colorId);
  }
}
