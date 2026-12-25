import type { Prisma } from '../generated/prisma/client.js';
import { peakUnits } from '../reservations/rules.js';

// Works with this.prisma or with a transaction client `tx`.
type Db = Prisma.TransactionClient;

// Units in use = quantities in APPROVED or CHECKED_OUT reservations whose window overlaps
// [startAt, endAt). Two windows overlap when each starts before the other ends.
export async function unitsInUse(
  db: Db,
  equipmentIds: number[],
  startAt: Date,
  endAt: Date,
): Promise<Map<number, number>> {
  const rows = await db.reservationItem.groupBy({
    by: ['equipmentId'],
    where: {
      equipmentId: { in: equipmentIds },
      reservation: {
        status: { in: ['APPROVED', 'CHECKED_OUT'] },
        startAt: { lt: endAt },
        endAt: { gt: startAt },
      },
    },
    _sum: { quantity: true },
  });
  return new Map(rows.map((r) => [r.equipmentId, r._sum.quantity ?? 0]));
}

// The most units of one item that are reserved at the same moment, from now on.
// Used to refuse lowering totalUnits below what is already promised (409).
export async function peakUnitsReserved(
  db: Db,
  equipmentId: number,
): Promise<number> {
  const items = await db.reservationItem.findMany({
    where: {
      equipmentId,
      reservation: {
        status: { in: ['APPROVED', 'CHECKED_OUT'] },
        endAt: { gt: new Date() },
      },
    },
    select: {
      quantity: true,
      reservation: { select: { startAt: true, endAt: true } },
    },
  });
  return peakUnits(
    items.map((i) => ({ ...i.reservation, quantity: i.quantity })),
  );
}
