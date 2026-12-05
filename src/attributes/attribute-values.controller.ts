import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AttributesService } from './attributes.service.js';
import { UpdateAttributeValueDto } from './dto/update-attribute-value.dto.js';

@ApiTags('Attribute values')
@Controller('attribute-values')
export class AttributeValuesController {
  constructor(private readonly attributesService: AttributesService) {}

  @Get(':id')
  @ApiOperation({ summary: 'Get an attribute value' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.attributesService.findValue(id);
  }

  @Get(':id/usage')
  @ApiOperation({ summary: 'How many products / variants use this value' })
  usage(@Param('id', ParseIntPipe) id: number) {
    return this.attributesService
      .findValue(id)
      .then(() => this.attributesService.getUsage([id]));
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update an attribute value' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateAttributeValueDto,
  ) {
    return this.attributesService.updateValue(id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Delete a value (blocked if in use and the attribute is strict)',
  })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.attributesService.removeValue(id);
  }
}
