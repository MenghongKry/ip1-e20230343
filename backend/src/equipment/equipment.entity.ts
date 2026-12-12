export const EQUIPMENT_STATUSES = [
  'ACTIVE',
  'MAINTENANCE',
  'ARCHIVED',
] as const;
export type EquipmentStatus = (typeof EQUIPMENT_STATUSES)[number];

// The shape the API returns. Same fields as Equipment in frontend/src/types.ts
// and the "equipment" array in frontend/mock/db.json.
// Ids are strings: "1", "2"... in memory, UUIDs once the data moves to PostgreSQL.
export interface Equipment {
  id: string;
  labId: string;
  name: string;
  category: string;
  description: string;
  totalUnits: number;
  status: EquipmentStatus;
}
