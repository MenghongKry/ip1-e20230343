import { IsIn, IsString, Length, ValidateIf } from 'class-validator';
import { Trim } from '../../common/trim.js';

export class ReturnReservationDto {
  @IsIn(['OK', 'DAMAGED'])
  returnCondition: 'OK' | 'DAMAGED';

  // Optional when OK, required (1-300 chars) when DAMAGED.
  @ValidateIf(
    (o: ReturnReservationDto) =>
      o.returnCondition === 'DAMAGED' || o.returnNote !== undefined,
  )
  @Trim()
  @IsString()
  @Length(1, 300)
  returnNote?: string;
}
