import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AttributesService } from './attributes.service.js';
import { CreateAttributeDto } from './dto/create-attribute.dto.js';
import { UpdateAttributeDto } from './dto/update-attribute.dto.js';
import { QueryAttributeDto } from './dto/query-attribute.dto.js';
import { CreateAttributeValueDto } from './dto/create-attribute-value.dto.js';

@ApiTags('Attributes')
@Controller('attributes')
export class AttributesController {
  constructor(private readonly attributesService: AttributesService) {}

  @Post()
  @ApiOperation({ summary: 'Create an attribute (e.g. Color, Size, Material)' })
  create(@Body() dto: CreateAttributeDto) {
    return this.attributesService.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'List attributes (add withValues=true for filter menus)',
  })
  findAll(@Query() query: QueryAttributeDto) {
    return this.attributesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get an attribute with its values' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.attributesService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an attribute' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAttributeDto,
  ) {
    return this.attributesService.update(id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete an attribute and its values (follows its delete policy)',
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.attributesService.remove(id);
  }

  @Get(':id/values')
  @ApiOperation({ summary: 'List the values of an attribute' })
  findValues(@Param('id', ParseIntPipe) id: number) {
    return this.attributesService.findValues(id);
  }

  @Post(':id/values')
  @ApiOperation({ summary: 'Add a value to an attribute (e.g. Brown, 42)' })
  createValue(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateAttributeValueDto,
  ) {
    return this.attributesService.createValue(id, dto);
  }
}
