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
  CreateProductImageDto,
  SortProductImagesDto,
  UpdateProductImageDto,
} from './dto/product-image.dto.js';
import type { ProductImage } from './entities/product-image.entity.js';
import { ProductImagesService } from './product-images.service.js';

@ApiTags('Product images')
@Controller('admin/products/:productId/images')
@UseGuards(JwtAuthGuard)
export class ProductImagesController {
  constructor(private readonly imagesService: ProductImagesService) {}

  @Get()
  findAll(
    @Param('productId', ParseIntPipe) productId: number,
  ): Promise<ProductImage[]> {
    return this.imagesService.findAll(productId);
  }

  @Post()
  create(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() dto: CreateProductImageDto,
  ): Promise<ProductImage> {
    return this.imagesService.create(productId, dto);
  }

  @Patch('sort')
  sort(
    @Param('productId', ParseIntPipe) productId: number,
    @Body() dto: SortProductImagesDto,
  ): Promise<ProductImage[]> {
    return this.imagesService.sort(productId, dto);
  }

  @Patch(':imageId')
  update(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('imageId', ParseIntPipe) imageId: number,
    @Body() dto: UpdateProductImageDto,
  ): Promise<ProductImage> {
    return this.imagesService.update(productId, imageId, dto);
  }

  @Post(':imageId/featured')
  @HttpCode(HttpStatus.OK)
  setFeatured(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('imageId', ParseIntPipe) imageId: number,
  ): Promise<ProductImage> {
    return this.imagesService.setFeatured(productId, imageId);
  }

  @Delete(':imageId')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('productId', ParseIntPipe) productId: number,
    @Param('imageId', ParseIntPipe) imageId: number,
  ): Promise<void> {
    return this.imagesService.remove(productId, imageId);
  }
}
