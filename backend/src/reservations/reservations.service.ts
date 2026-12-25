import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type {
  Prisma,
  ReservationStatus,
  User,
} from '../generated/prisma/client.js';
import { unitsInUse } from '../equipment/availability.js';
import { checkWindow } from './rules.js';
import { CreateReservationDto } from './dto/create-reservation.dto.js';
import { RejectReservationDto } from './dto/reject-reservation.dto.js';
import { ReturnReservationDto } from './dto/return-reservation.dto.js';
import { ListReservationsQuery } from './dto/list-reservations.query.js';

const HOUR = 3_600_000;
const MAX_ACTIVE = 3;
const ACTIVE: ReservationStatus[] = ['PENDING', 'APPROVED', 'CHECKED_OUT'];

// Every reservation is returned with its items, in the shape of docs/api-contract.md.
const withItems = {
  items: { select: { equipmentId: true, quantity: true } },
} satisfies Prisma.ReservationInclude;

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  // ---------- reading ----------

  // A student only sees their own reservations; staff and admins see all.
  async findAll(userId: number | undefined, query: ListReservationsQuery) {
    const user = userId ? await this.findUser(userId) : undefined;
    return this.prisma.reservation.findMany({
      where: {
        status: query.status,
        ...(user?.role === 'STUDENT' && { studentId: user.id }),
      },
      include: withItems,
      orderBy: { createdAt: 'desc' },
    });
  }

  // CHECKED_OUT and past endAt: overdue is computed, not stored.
  findOverdue() {
    return this.prisma.reservation.findMany({
      where: { status: 'CHECKED_OUT', endAt: { lt: new Date() } },
      include: withItems,
      orderBy: { endAt: 'asc' }, // most overdue first
    });
  }

  // Another student's reservation is a 404, not a 403: we do not even say it exists.
  async findOne(id: number, userId?: number) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      include: withItems,
    });
    const user = userId ? await this.findUser(userId) : undefined;
    if (
      !reservation ||
      (user?.role === 'STUDENT' && reservation.studentId !== user.id)
    )
      throw new NotFoundException(`Reservation ${id} not found`);
    return reservation;
  }

  // ---------- creating ----------

  async create(userId: number | undefined, dto: CreateReservationDto) {
    const student = await this.requireStudent(userId);
    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);
    checkWindow(startAt, endAt);
    const ids = dto.items.map((i) => i.equipmentId);
    if (new Set(ids).size !== ids.length)
      throw new BadRequestException(
        'Each equipment can appear only once in items',
      );

    // One transaction: the checks and the insert succeed or fail together.
    return this.prisma.$transaction(async (tx) => {
      // Lock this student's row until COMMIT. A second request from the same student
      // waits here, so two parallel requests cannot both pass the "max 3 active" count.
      await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${student.id} FOR UPDATE`;
      const active = await tx.reservation.count({
        where: { studentId: student.id, status: { in: ACTIVE } },
      });
      if (active >= MAX_ACTIVE)
        throw new ConflictException(
          `You already have ${MAX_ACTIVE} active reservations`,
        );

      await this.checkFreeUnits(tx, dto.items, startAt, endAt);

      // Nested create: the reservation and its items in one go.
      return tx.reservation.create({
        data: {
          studentId: student.id,
          startAt,
          endAt,
          purpose: dto.purpose,
          items: {
            create: dto.items.map((i) => ({
              equipmentId: i.equipmentId,
              quantity: i.quantity,
            })),
          },
        },
        include: withItems,
      });
    });
  }

  // ---------- status changes ----------
  // PENDING -> APPROVED -> CHECKED_OUT -> RETURNED, PENDING -> REJECTED,
  // PENDING/APPROVED -> CANCELLED. Anything else is 409.

  async cancel(id: number, userId: number | undefined) {
    const student = await this.requireStudent(userId);
    await this.findOne(id, student.id); // 404 if missing or someone else's
    return this.transition(this.prisma, id, ['PENDING', 'APPROVED'], {
      status: 'CANCELLED',
    });
  }

  approve(id: number) {
    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id },
        include: withItems,
      });
      if (!reservation)
        throw new NotFoundException(`Reservation ${id} not found`);
      // Lock the equipment rows: two staff approving overlapping requests at the same
      // moment are run one after the other, so the second sees the first one's units.
      const ids = reservation.items.map((i) => i.equipmentId);
      await tx.$queryRaw`SELECT id FROM "Equipment" WHERE id = ANY(${ids}::int[]) ORDER BY id FOR UPDATE`;
      if (reservation.status === 'PENDING')
        await this.checkFreeUnits(
          tx,
          reservation.items,
          reservation.startAt,
          reservation.endAt,
        );
      return this.transition(tx, id, ['PENDING'], { status: 'APPROVED' });
    });
  }

  reject(id: number, dto: RejectReservationDto) {
    return this.transition(this.prisma, id, ['PENDING'], {
      status: 'REJECTED',
      rejectReason: dto.rejectReason,
    });
  }

  // Pick-up is allowed from 30 minutes before startAt.
  async pickup(id: number) {
    const reservation = await this.findOne(id);
    if (
      reservation.status === 'APPROVED' &&
      Date.now() < reservation.startAt.getTime() - 0.5 * HOUR
    )
      throw new ConflictException(
        'Too early: pick-up opens 30 minutes before startAt',
      );
    return this.transition(this.prisma, id, ['APPROVED'], {
      status: 'CHECKED_OUT',
      pickedUpAt: new Date(),
    });
  }

  // Two writes that belong together: the reservation is RETURNED and, when DAMAGED,
  // its equipment goes to MAINTENANCE. If either fails, neither is saved.
  return(id: number, dto: ReturnReservationDto) {
    return this.prisma.$transaction(async (tx) => {
      const updated = await this.transition(tx, id, ['CHECKED_OUT'], {
        status: 'RETURNED',
        returnedAt: new Date(),
        returnCondition: dto.returnCondition,
        returnNote: dto.returnNote ?? null,
      });
      if (dto.returnCondition === 'DAMAGED') {
        await tx.equipment.updateMany({
          where: { id: { in: updated.items.map((i) => i.equipmentId) } },
          data: { status: 'MAINTENANCE' },
        });
      }
      return updated;
    });
  }

  // ---------- helpers ----------

  // The same idea as the week 9 booking: the allowed "from" statuses are in the WHERE
  // of the UPDATE, so two staff clicking at once cannot both change the status.
  private async transition(
    db: Prisma.TransactionClient,
    id: number,
    from: ReservationStatus[],
    data: Prisma.ReservationUpdateManyMutationInput,
  ) {
    const { count } = await db.reservation.updateMany({
      where: { id, status: { in: from } },
      data,
    });
    const reservation = await db.reservation.findUnique({
      where: { id },
      include: withItems,
    });
    if (!reservation)
      throw new NotFoundException(`Reservation ${id} not found`);
    if (count === 0)
      throw new ConflictException(
        `Reservation is ${reservation.status}; this needs ${from.join(' or ')}`,
      );
    return reservation;
  }

  // 400 if an item does not exist or is not ACTIVE; 409 if there are not enough free units.
  private async checkFreeUnits(
    tx: Prisma.TransactionClient,
    items: { equipmentId: number; quantity: number }[],
    startAt: Date,
    endAt: Date,
  ): Promise<void> {
    const ids = items.map((i) => i.equipmentId);
    const equipment = await tx.equipment.findMany({
      where: { id: { in: ids } },
    });
    const inUse = await unitsInUse(tx, ids, startAt, endAt);
    for (const item of items) {
      const e = equipment.find((x) => x.id === item.equipmentId);
      if (!e)
        throw new BadRequestException(
          `Equipment ${item.equipmentId} does not exist`,
        );
      if (e.status !== 'ACTIVE')
        throw new BadRequestException(`${e.name} is ${e.status}`);
      const free = e.totalUnits - (inUse.get(e.id) ?? 0);
      if (item.quantity > free)
        throw new ConflictException(
          `Only ${free} unit(s) of ${e.name} free in that window`,
        );
    }
  }

  private async findUser(id: number): Promise<User> {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    if (!user || !user.isActive)
      throw new UnauthorizedException('Unknown or inactive user');
    return user;
  }

  // TEMPORARY until login (week 10): the user comes from the X-User-Id header.
  private async requireStudent(userId: number | undefined): Promise<User> {
    if (!userId)
      throw new UnauthorizedException(
        'Log in first (until week 10: send X-User-Id)',
      );
    const user = await this.findUser(userId);
    if (user.role !== 'STUDENT')
      throw new ForbiddenException('Only students can do this');
    return user;
  }
}
