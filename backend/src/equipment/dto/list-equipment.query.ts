import { IsIn, IsOptional, IsString } from 'class-validator';
import {
  EQUIPMENT_STATUSES,
  type EquipmentStatus,
} from '../equipment.entity.js';

// GET /equipment?search=scope&labId=1&category=Measurement&status=ACTIVE
// Query values always arrive as strings, so every field here is a string.
export class ListEquipmentQuery {
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsString()
  labId?: string;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsIn(EQUIPMENT_STATUSES)
  status?: EquipmentStatus;
}
