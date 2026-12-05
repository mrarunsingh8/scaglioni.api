import { OmitType, PartialType } from '@nestjs/swagger';
import { CreateVariantDto } from './create-variant.dto.js';

/** Combination (attributeValueIds) cannot be changed — delete and recreate instead */
export class UpdateVariantDto extends PartialType(
  OmitType(CreateVariantDto, ['attributeValueIds'] as const),
) {}
