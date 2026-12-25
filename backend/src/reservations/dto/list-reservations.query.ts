import { IsIn, IsOptional } from 'class-validator';
import { ReservationStatus } from '../../generated/prisma/enums.js';

export class ListReservationsQuery {
  @IsOptional()
  @IsIn(Object.values(ReservationStatus))
  status?: ReservationStatus;
}
