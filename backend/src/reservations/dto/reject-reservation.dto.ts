import { IsString, Length } from 'class-validator';
import { Trim } from '../../common/trim.js';

export class RejectReservationDto {
  @Trim()
  @IsString()
  @Length(5, 200)
  rejectReason: string;
}
