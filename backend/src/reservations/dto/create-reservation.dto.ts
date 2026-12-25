import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsInt,
  IsISO8601,
  IsString,
  Length,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../common/trim.js';
import { MAX_ID } from '../../common/parse-id.js';

export class ReservationItemDto {
  @IsInt()
  @Min(1)
  @Max(MAX_ID)
  equipmentId: number;

  @IsInt()
  @Min(1)
  @Max(5)
  quantity: number;
}

// The rules that compare dates with each other or with "now" (at least 1 hour ahead,
// endAt after startAt, at most 7 days) are checked in the service.
export class CreateReservationDto {
  @IsISO8601({ strict: true })
  startAt: string;

  @IsISO8601({ strict: true })
  endAt: string;

  @Trim()
  @IsString()
  @Length(10, 300)
  purpose: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => ReservationItemDto) // turn each plain object into a ReservationItemDto so it is validated
  items: ReservationItemDto[];
}
