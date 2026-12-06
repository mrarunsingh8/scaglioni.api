import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import {
  AddProductSizeDto,
  UpdateProductSizeStockDto,
} from './dto/product-size.dto.js';
import type { ProductSize } from './entities/product-size.entity.js';
import { ProductSizesService } from './product-sizes.service.js';

@ApiTags('Product sizes')
@Controller('admin/products/:productId/sizes')
@UseGuards(JwtAuthGuard)
export class ProductSizesController {
  constructor(private readonly sizesService: ProductSizesService) {}

  @Get()
  findAll(
    @Param('productId', ParseIntPipe) productId: number,
  ): Promise<ProductSize[]> {
    return this.sizesService.findAll(productId);
  }

  @Post()
  add(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() dto: AddProductSizeDto,
  ): Promise<ProductSize> {
    return this.sizesService.add(productId, dto);
  }

  @Patch(':sizeId')
  updateStock(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('sizeId', ParseIntPipe) sizeId: number,
    @Body() dto: UpdateProductSizeStockDto,
  ): Promise<ProductSize> {
    return this.sizesService.updateStock(productId, sizeId, dto);
  }

  @Delete(':sizeId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('sizeId', ParseIntPipe) sizeId: number,
  ): Promise<void> {
    return this.sizesService.remove(productId, sizeId);
  }
}
