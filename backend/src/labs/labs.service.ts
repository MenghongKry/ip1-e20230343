import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Lab } from '../generated/prisma/client.js';
import { isUniqueViolation } from '../common/prisma-errors.js';
import { CreateLabDto } from './dto/create-lab.dto.js';
import { UpdateLabDto } from './dto/update-lab.dto.js';

@Injectable()
export class LabsService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(): Promise<Lab[]> {
    return this.prisma.lab.findMany({ orderBy: { name: 'asc' } });
  }

  async findOne(id: number): Promise<Lab> {
    const lab = await this.prisma.lab.findUnique({ where: { id } });
    if (!lab) throw new NotFoundException(`Lab ${id} not found`);
    return lab;
  }

  async create(dto: CreateLabDto): Promise<Lab> {
    try {
      return await this.prisma.lab.create({ data: dto });
    } catch (e) {
      if (isUniqueViolation(e))
        throw new ConflictException(`A lab named "${dto.name}" already exists`);
      throw e;
    }
  }

  async update(id: number, dto: UpdateLabDto): Promise<Lab> {
    await this.findOne(id);
    try {
      return await this.prisma.lab.update({ where: { id }, data: dto });
    } catch (e) {
      if (isUniqueViolation(e))
        throw new ConflictException(`A lab named "${dto.name}" already exists`);
      throw e;
    }
  }

  // 409 while the lab still has equipment (the FK is onDelete: Restrict, so the
  // database would refuse anyway; checking first gives a clear message).
  async remove(id: number): Promise<void> {
    await this.findOne(id);
    const count = await this.prisma.equipment.count({ where: { labId: id } });
    if (count > 0)
      throw new ConflictException(`Lab still has ${count} equipment item(s)`);
    await this.prisma.lab.delete({ where: { id } });
  }
}
