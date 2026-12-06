import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Color } from '../colors/entities/color.entity.js';
import { Group } from '../group/entities/group.entity.js';
import { Material } from '../materials/entities/material.entity.js';
import { Size } from '../sizes/entities/size.entity.js';
import { ProductColor } from './entities/product-color.entity.js';
import { ProductImage } from './entities/product-image.entity.js';
import { ProductSize } from './entities/product-size.entity.js';
import { Product } from './entities/product.entity.js';
import { ProductColorsController } from './product-colors.controller.js';
import { ProductColorsService } from './product-colors.service.js';
import { ProductImagesController } from './product-images.controller.js';
import { ProductImagesService } from './product-images.service.js';
import { ProductSizesController } from './product-sizes.controller.js';
import { ProductSizesService } from './product-sizes.service.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      ProductImage,
      ProductColor,
      ProductSize,
      Group,
      Color,
      Material,
      Size,
    ]),
  ],
  controllers: [
    ProductsController,
    ProductImagesController,
    ProductColorsController,
    ProductSizesController,
  ],
  providers: [
    ProductsService,
    ProductImagesService,
    ProductColorsService,
    ProductSizesService,
  ],
})
export class ProductsModule {}
