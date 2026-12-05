import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AttributesService } from './attributes.service.js';
import { AttributesController } from './attributes.controller.js';
import { AttributeValuesController } from './attribute-values.controller.js';
import { Attribute } from './entities/attribute.entity.js';
import { AttributeValue } from './entities/attribute-value.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Attribute, AttributeValue])],
  controllers: [AttributesController, AttributeValuesController],
  providers: [AttributesService],
  exports: [AttributesService],
})
export class AttributesModule {}
