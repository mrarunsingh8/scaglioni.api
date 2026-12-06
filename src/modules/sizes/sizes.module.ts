import { Module } from '@nestjs/common';
import { SizesService } from './sizes.service.js';
import { SizesController } from './sizes.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Size } from './entities/size.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Size])],
  controllers: [SizesController],
  providers: [SizesService],
})
export class SizesModule {}
