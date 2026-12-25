import type { Equipment, Reservation, ReservationStatus } from '@/types'

/** Statuses that hold units. PENDING does not: approval re-checks availability. */
export const HOLDING_STATUSES: ReservationStatus[] = ['APPROVED', 'CHECKED_OUT']
/** Statuses that count toward the 3-active-reservations limit. */
export const ACTIVE_STATUSES: ReservationStatus[] = ['PENDING', 'APPROVED', 'CHECKED_OUT']
export const MAX_ACTIVE_RESERVATIONS = 3

function overlaps(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd
}

/**
 * Units of `equipment` that are free for the window [start, end).
 * The backend will do the same check inside a transaction (NFR4);
 * the frontend copy only gives early feedback.
 */
export function freeUnits(
  equipment: Equipment,
  reservations: Reservation[],
  start: Date,
  end: Date,
  ignoreReservationId?: string,
): number {
  if (equipment.status !== 'ACTIVE') return 0
  const booked = reservations
    .filter((r) => r.id !== ignoreReservationId)
    .filter((r) => HOLDING_STATUSES.includes(r.status))
    .filter((r) => overlaps(new Date(r.startAt), new Date(r.endAt), start, end))
    .flatMap((r) => r.items)
    .filter((item) => item.equipmentId === equipment.id)
    .reduce((sum, item) => sum + item.quantity, 0)
  return Math.max(0, equipment.totalUnits - booked)
}
