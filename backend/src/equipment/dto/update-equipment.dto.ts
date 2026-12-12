import { PartialType } from '@nestjs/mapped-types';
import { CreateEquipmentDto } from './create-equipment.dto.js';

// Every field of CreateEquipmentDto, all optional, with the same validation rules.
// Used by PATCH: the client sends only the fields it changes.
export class UpdateEquipmentDto extends PartialType(CreateEquipmentDto) {}
