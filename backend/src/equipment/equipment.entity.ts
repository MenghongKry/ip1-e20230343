import { EquipmentStatus } from '../generated/prisma/enums.js';

// The Equipment type itself now comes from Prisma (src/generated/prisma), generated
// from prisma/schema.prisma, so the database, the service and the API share one shape.
export type { Equipment, EquipmentStatus } from '../generated/prisma/client.js';
export const EQUIPMENT_STATUSES = Object.values(EquipmentStatus);
