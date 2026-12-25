import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Prisma } from '../generated/prisma/client.js';
import type { Equipment } from './equipment.entity.js';
import { CreateEquipmentDto } from './dto/create-equipment.dto.js';
import { UpdateEquipmentDto } from './dto/update-equipment.dto.js';
import { ListEquipmentQuery } from './dto/list-equipment.query.js';
import { AvailabilityQuery } from './dto/availability.query.js';
import { peakUnitsReserved, unitsInUse } from './availability.js';

// Same methods and status codes as the in-memory version (M2 contract),
// but the data now lives in PostgreSQL, so every method is async.
@Injectable()
export class EquipmentService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: ListEquipmentQuery = {}): Promise<Equipment[]> {
    const search = query.search?.trim();
    const where: Prisma.EquipmentWhereInput = {
      // Archived items are hidden unless they are asked for with ?status=ARCHIVED (staff page).
      status: query.status ?? { not: 'ARCHIVED' },
      labId: query.labId,
      ...(query.category && {
        category: { equals: query.category, mode: 'insensitive' },
      }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { category: { contains: search, mode: 'insensitive' } },
        ],
      }),
    };
    return this.prisma.equipment.findMany({ where, orderBy: { name: 'asc' } });
  }

  async findOne(id: number): Promise<Equipment> {
    const item = await this.prisma.equipment.findUnique({ where: { id } });
    if (!item) throw new NotFoundException(`Equipment ${id} not found`);
    return item;
  }

  async availability(id: number, query: AvailabilityQuery) {
    const item = await this.findOne(id);
    const startAt = new Date(query.startAt);
    const endAt = new Date(query.endAt);
    if (endAt <= startAt)
      throw new BadRequestException('endAt must be after startAt');
    const inUse =
      (await unitsInUse(this.prisma, [id], startAt, endAt)).get(id) ?? 0;
    // Equipment in MAINTENANCE or ARCHIVED cannot be lent: 0 free units.
    const freeUnits =
      item.status === 'ACTIVE' ? Math.max(0, item.totalUnits - inUse) : 0;
    return {
      equipmentId: id,
      totalUnits: item.totalUnits,
      unitsInUse: inUse,
      freeUnits,
    };
  }

  async create(dto: CreateEquipmentDto): Promise<Equipment> {
    await this.assertLabExists(dto.labId);
    return this.prisma.equipment.create({ data: dto });
  }

  async update(id: number, dto: UpdateEquipmentDto): Promise<Equipment> {
    await this.findOne(id); // 404 if missing
    if (dto.labId) await this.assertLabExists(dto.labId);
    if (dto.totalUnits !== undefined) {
      const peak = await peakUnitsReserved(this.prisma, id);
      if (dto.totalUnits < peak)
        throw new ConflictException(
          `${peak} unit(s) are already reserved at the same time`,
        );
    }
    return this.prisma.equipment.update({ where: { id }, data: dto }); // only the fields sent
  }

  // Reservations are history: equipment that was ever reserved can only be archived.
  async remove(id: number): Promise<void> {
    await this.findOne(id);
    const used = await this.prisma.reservationItem.count({
      where: { equipmentId: id },
    });
    if (used > 0)
      throw new ConflictException(
        'Equipment has reservations; archive it instead',
      );
    await this.prisma.equipment.delete({ where: { id } });
  }

  private async assertLabExists(labId: number): Promise<void> {
    const lab = await this.prisma.lab.findUnique({ where: { id: labId } });
    if (!lab) throw new BadRequestException(`Lab ${labId} does not exist`);
  }
}
