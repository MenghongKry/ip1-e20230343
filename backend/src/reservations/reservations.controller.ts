import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { ParseIdPipe } from '../common/parse-id.js';
import { ReservationsService } from './reservations.service.js';
import { CurrentUserId } from '../common/current-user.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { RejectReservationDto } from './dto/reject-reservation.dto.js';
import { ReturnReservationDto } from './dto/return-reservation.dto.js';
import { ListReservationsQuery } from './dto/list-reservations.query.js';

// Week 10: guards and @Roles per route (Access column of docs/api-contract.md),
// and the user from the JWT instead of @CurrentUserId().
@Controller('reservations')
export class ReservationsController {
  constructor(private readonly reservations: ReservationsService) {}

  @Get()
  findAll(
    @CurrentUserId() userId: number | undefined,
    @Query() query: ListReservationsQuery,
  ) {
    return this.reservations.findAll(userId, query);
  }

  // Declared before ':id', or Nest would read "overdue" as an id.
  @Get('overdue')
  findOverdue() {
    return this.reservations.findOverdue();
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIdPipe) id: number,
    @CurrentUserId() userId: number | undefined,
  ) {
    return this.reservations.findOne(id, userId);
  }

  @Post()
  create(
    @CurrentUserId() userId: number | undefined,
    @Body() dto: CreateReservationDto,
  ) {
    return this.reservations.create(userId, dto);
  }

  // Actions on a reservation are POSTs that answer 200 with the updated reservation.
  @Post(':id/cancel')
  @HttpCode(200)
  cancel(
    @Param('id', ParseIdPipe) id: number,
    @CurrentUserId() userId: number | undefined,
  ) {
    return this.reservations.cancel(id, userId);
  }

  @Post(':id/approve')
  @HttpCode(200)
  approve(@Param('id', ParseIdPipe) id: number) {
    return this.reservations.approve(id);
  }

  @Post(':id/reject')
  @HttpCode(200)
  reject(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: RejectReservationDto,
  ) {
    return this.reservations.reject(id, dto);
  }

  @Post(':id/pickup')
  @HttpCode(200)
  pickup(@Param('id', ParseIdPipe) id: number) {
    return this.reservations.pickup(id);
  }

  @Post(':id/return')
  @HttpCode(200)
  return(
    @Param('id', ParseIdPipe) id: number,
    @Body() dto: ReturnReservationDto,
  ) {
    return this.reservations.return(id, dto);
  }
}
