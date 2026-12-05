import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductsService } from './products.service.js';
import { ProductsController } from './products.controller.js';
import { Product } from './entities/product.entity.js';
import { ProductVariant } from './entities/product-variant.entity.js';
import { Group } from '../modules/group/entities/group.entity.js';
import { AttributeValue } from '../attributes/entities/attribute-value.entity.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Product, ProductVariant, Group, AttributeValue]),
  ],
  controllers: [ProductsController],
  providers: [ProductsService],
})
export class ProductsModule {}
