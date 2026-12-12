import { Injectable, NotFoundException } from '@nestjs/common';
import type { Equipment } from './equipment.entity.js';
import { CreateEquipmentDto } from './dto/create-equipment.dto.js';
import { UpdateEquipmentDto } from './dto/update-equipment.dto.js';
import { ListEquipmentQuery } from './dto/list-equipment.query.js';
import { seedEquipment } from './seed.js';

// The service holds the data and the rules. It knows nothing about HTTP,
// except that it throws Nest exceptions, which Nest turns into status codes.
@Injectable()
export class EquipmentService {
  private equipment: Equipment[] = seedEquipment();
  private nextId = this.equipment.length + 1;

  findAll(query: ListEquipmentQuery = {}): Equipment[] {
    const q = query.search?.trim().toLowerCase() ?? '';
    return (
      this.equipment
        // Archived items are hidden unless they are asked for with ?status=ARCHIVED (staff page).
        .filter((e) =>
          query.status ? e.status === query.status : e.status !== 'ARCHIVED',
        )
        .filter((e) => !query.labId || e.labId === query.labId)
        .filter(
          (e) =>
            !query.category ||
            e.category.toLowerCase() === query.category.toLowerCase(),
        )
        .filter(
          (e) =>
            q === '' ||
            e.name.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q),
        )
        .sort((a, b) => a.name.localeCompare(b.name))
    );
  }

  findOne(id: string): Equipment {
    const item = this.equipment.find((e) => e.id === id);
    if (!item) throw new NotFoundException(`Equipment ${id} not found`);
    return item;
  }

  // TODO (labs module): check that dto.labId exists and throw
  // BadRequestException(`Lab ${dto.labId} does not exist`) if not, in create and update.
  create(dto: CreateEquipmentDto): Equipment {
    // Copy each field by name: the DTO is a class instance, and naming the fields
    // makes it clear what is stored (and that `id` comes from the server).
    const item: Equipment = {
      id: String(this.nextId++),
      labId: dto.labId,
      name: dto.name,
      category: dto.category,
      description: dto.description ?? '',
      totalUnits: dto.totalUnits,
      status: dto.status ?? 'ACTIVE',
    };
    this.equipment.push(item);
    return item;
  }

  // TODO (reservations module): 409 when totalUnits goes below the units currently reserved.
  update(id: string, dto: UpdateEquipmentDto): Equipment {
    const item = this.findOne(id); // 404 if missing
    Object.assign(item, dto); // copies only the fields the client sent
    return item;
  }

  // TODO (reservations module): 409 "Equipment has reservations; archive it instead".
  remove(id: string): void {
    this.findOne(id);
    this.equipment = this.equipment.filter((e) => e.id !== id);
  }
}
