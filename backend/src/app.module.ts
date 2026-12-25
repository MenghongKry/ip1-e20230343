import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module.js';
import { LabsModule } from './labs/labs.module.js';
import { EquipmentModule } from './equipment/equipment.module.js';
import { ReservationsModule } from './reservations/reservations.module.js';

// Root module: one import per feature module (users and auth come in week 10).
@Module({
  imports: [PrismaModule, LabsModule, EquipmentModule, ReservationsModule],
})
export class AppModule {}
