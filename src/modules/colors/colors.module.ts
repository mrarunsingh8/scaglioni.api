import { Module } from '@nestjs/common';
import { ColorsService } from './colors.service.js';
import { ColorsController } from './colors.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Color } from './entities/color.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Color])],
  controllers: [ColorsController],
  providers: [ColorsService],
})
export class ColorsModule {}
