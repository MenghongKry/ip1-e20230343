import { describe, expect, it } from 'vitest'
import { freeUnits } from '../availability'
import type { Equipment, Reservation } from '@/types'

const scope: Equipment = {
  id: 'eq1',
  labId: 'lab1',
  name: 'Oscilloscope',
  category: 'Electronics',
  description: '',
  totalUnits: 4,
  status: 'ACTIVE',
}

function reservation(
  status: Reservation['status'],
  startAt: string,
  endAt: string,
  quantity: number,
): Reservation {
  return {
    id: `r-${status}-${startAt}`,
    studentId: 'u1',
    startAt,
    endAt,
    purpose: 'Lab session',
    status,
    rejectReason: null,
    items: [{ equipmentId: 'eq1', quantity }],
    createdAt: '2026-11-01T00:00:00Z',
  }
}

const start = new Date('2026-12-01T09:00:00Z')
const end = new Date('2026-12-01T12:00:00Z')

describe('freeUnits', () => {
  it('subtracts approved and checked-out units that overlap the window', () => {
    const list = [
      reservation('APPROVED', '2026-12-01T08:00:00Z', '2026-12-01T10:00:00Z', 1),
      reservation('CHECKED_OUT', '2026-12-01T11:00:00Z', '2026-12-01T13:00:00Z', 2),
    ]
    expect(freeUnits(scope, list, start, end)).toBe(1)
  })

  it('ignores pending reservations and windows that only touch', () => {
    const list = [
      reservation('PENDING', '2026-12-01T09:00:00Z', '2026-12-01T12:00:00Z', 3),
      reservation('APPROVED', '2026-12-01T12:00:00Z', '2026-12-01T14:00:00Z', 4),
    ]
    expect(freeUnits(scope, list, start, end)).toBe(4)
  })

  it('returns 0 for equipment that is not active', () => {
    expect(freeUnits({ ...scope, status: 'MAINTENANCE' }, [], start, end)).toBe(0)
  })
})
