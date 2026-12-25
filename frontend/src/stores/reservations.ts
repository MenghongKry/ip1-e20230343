import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import { ApiError, errorMessage } from '@/api/http'
import { reservationService } from '@/api/reservation.service'
import { ACTIVE_STATUSES, MAX_ACTIVE_RESERVATIONS, freeUnits } from '@/utils/availability'
import { useAuthStore } from './auth'
import { useEquipmentStore } from './equipment'
import type { LoadStatus, NewReservation, Reservation, ReservationStatus } from '@/types'

/**
 * Reservations. Every page that shows availability or a reservation list reads
 * from here, and every status change goes through an action here, so a change
 * made on one page (e.g. approve) shows up on all the others without a reload.
 */
export const useReservationStore = defineStore('reservations', () => {
  const all = ref<Reservation[]>([])
  const status = ref<LoadStatus>('idle')
  const error = ref<string | null>(null)

  const auth = useAuthStore()

  const mine = computed(() =>
    all.value
      .filter((r) => r.studentId === auth.user?.id)
      .sort((a, b) => b.startAt.localeCompare(a.startAt)),
  )
  const myActiveCount = computed(
    () => mine.value.filter((r) => ACTIVE_STATUSES.includes(r.status)).length,
  )
  const pending = computed(() =>
    all.value
      .filter((r) => r.status === 'PENDING')
      .sort((a, b) => a.startAt.localeCompare(b.startAt)),
  )
  /** Checked out and past the end time, most overdue first (US6). */
  const overdue = computed(() => {
    const now = new Date().toISOString()
    return all.value
      .filter((r) => r.status === 'CHECKED_OUT' && r.endAt < now)
      .sort((a, b) => a.endAt.localeCompare(b.endAt))
  })

  async function fetchAll(force = false): Promise<void> {
    if (status.value === 'loading') return
    if (status.value === 'success' && !force) return
    status.value = 'loading'
    error.value = null
    try {
      all.value = await reservationService.list()
      status.value = 'success'
    } catch (e) {
      error.value = errorMessage(e)
      status.value = 'error'
    }
  }

  function replace(updated: Reservation): void {
    all.value = all.value.map((r) => (r.id === updated.id ? updated : r))
  }

  /** Same rules the API will enforce with 409s (US4). */
  function checkCanBook(data: NewReservation, ignoreId?: string): void {
    const equipment = useEquipmentStore()
    const start = new Date(data.startAt)
    const end = new Date(data.endAt)
    for (const item of data.items) {
      const eq = equipment.byId(item.equipmentId)
      if (!eq) throw new ApiError('Unknown equipment', 400)
      const free = freeUnits(eq, all.value, start, end, ignoreId)
      if (item.quantity > free) {
        throw new ApiError(`Only ${free} units of ${eq.name} are free for that time`, 409)
      }
    }
  }

  async function create(data: NewReservation): Promise<Reservation> {
    if (!auth.user) throw new ApiError('Log in to reserve equipment', 401)
    // Refresh first so the checks below use the latest bookings.
    await fetchAll(true)
    if (myActiveCount.value >= MAX_ACTIVE_RESERVATIONS) {
      throw new ApiError(`You already have ${MAX_ACTIVE_RESERVATIONS} active reservations`, 409)
    }
    checkCanBook(data)
    const created = await reservationService.create(auth.user.id, data)
    all.value = [...all.value, created]
    return created
  }

  async function changeStatus(
    id: string,
    to: ReservationStatus,
    allowedFrom: ReservationStatus[],
    extra: Partial<Reservation> = {},
  ): Promise<void> {
    const current = all.value.find((r) => r.id === id)
    if (!current) throw new ApiError('Reservation not found', 404)
    if (!allowedFrom.includes(current.status)) {
      throw new ApiError(`Cannot change reservation from ${current.status} to ${to}`, 409)
    }
    replace(await reservationService.updateStatus(id, to, extra))
  }

  const cancel = (id: string) => changeStatus(id, 'CANCELLED', ['PENDING', 'APPROVED'])

  async function approve(id: string): Promise<void> {
    const r = all.value.find((x) => x.id === id)
    if (!r) throw new ApiError('Reservation not found', 404)
    try {
      checkCanBook(r, r.id)
    } catch {
      throw new ApiError('Not enough free units to approve', 409)
    }
    await changeStatus(id, 'APPROVED', ['PENDING'])
  }

  const reject = (id: string, reason: string) =>
    changeStatus(id, 'REJECTED', ['PENDING'], { rejectReason: reason.trim() })

  /** Pick-up from 30 minutes before the start (FR8). */
  async function pickUp(id: string): Promise<void> {
    const r = all.value.find((x) => x.id === id)
    if (!r) throw new ApiError('Reservation not found', 404)
    if (r.status === 'APPROVED' && Date.now() < new Date(r.startAt).getTime() - 30 * 60_000) {
      throw new ApiError('Pick-up opens 30 minutes before the start time', 409)
    }
    await changeStatus(id, 'CHECKED_OUT', ['APPROVED'], { pickedUpAt: new Date().toISOString() })
  }

  /** Return with a condition; a damaged return moves the equipment to maintenance (FR8). */
  async function returnItems(id: string, condition: 'OK' | 'DAMAGED', note = ''): Promise<void> {
    const r = all.value.find((x) => x.id === id)
    if (!r) throw new ApiError('Reservation not found', 404)
    if (condition === 'DAMAGED' && !note.trim()) {
      throw new ApiError('Describe the damage', 400)
    }
    await changeStatus(id, 'RETURNED', ['CHECKED_OUT'], {
      returnedAt: new Date().toISOString(),
      returnCondition: condition,
      returnNote: note.trim() || undefined,
    })
    if (condition === 'DAMAGED') {
      const equipment = useEquipmentStore()
      await Promise.all(r.items.map((item) => equipment.setStatus(item.equipmentId, 'MAINTENANCE')))
    }
  }

  return {
    all,
    status,
    error,
    mine,
    myActiveCount,
    pending,
    overdue,
    fetchAll,
    create,
    cancel,
    approve,
    reject,
    pickUp,
    returnItems,
  }
})
