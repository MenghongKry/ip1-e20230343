import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Trim } from '../../common/trim.js';
import { MAX_ID } from '../../common/parse-id.js';
import {
  EQUIPMENT_STATUSES,
  type EquipmentStatus,
} from '../equipment.entity.js';

// What a client may send to create equipment (rules from docs/api-contract.md).
// `id` is not here: the server decides it, so a client cannot set it
// (sending it is a 400 because of forbidNonWhitelisted).
export class CreateEquipmentDto {
  @IsInt() // a number like 2, not "2"
  @Min(1)
  @Max(MAX_ID)
  labId: number;

  @Trim()
  @IsString()
  @Length(2, 100)
  name: string;

  @Trim()
  @IsString()
  @Length(1, 50)
  category: string;

  @IsInt() // 2.5 or "4" (a string) are refused
  @Min(1)
  @Max(100)
  totalUnits: number;

  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsIn(EQUIPMENT_STATUSES)
  status?: EquipmentStatus;
}
