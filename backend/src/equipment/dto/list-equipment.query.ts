import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { MAX_ID } from '../../common/parse-id.js';
import {
  EQUIPMENT_STATUSES,
  type EquipmentStatus,
} from '../equipment.entity.js';

// GET /equipment?search=scope&labId=2&category=Measurement&status=ACTIVE
export class ListEquipmentQuery {
  @IsOptional()
  @IsString()
  search?: string;

  // Everything in a query string is text: @Type turns "2" into 2 before @IsInt checks it.
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_ID)
  labId?: number;

  @IsOptional()
  @IsString()
  category?: string;

  @IsOptional()
  @IsIn(EQUIPMENT_STATUSES)
  status?: EquipmentStatus;
}
