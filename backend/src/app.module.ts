import { Module } from '@nestjs/common';
import { EquipmentModule } from './equipment/equipment.module.js';

// Root module: one import per feature module (labs, reservations, users and auth come next).
@Module({
  imports: [EquipmentModule],
})
export class AppModule {}
