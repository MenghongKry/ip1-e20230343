import type { NewReservation, Reservation, ReservationStatus } from '@/types'
import { http } from './http'

export const reservationService = {
  /** All reservations. The mock API has no auth, so the stores filter by user. */
  list: () => http.get<Reservation[]>('/reservations'),
  listByStudent: (studentId: string) =>
    http.get<Reservation[]>(`/reservations?studentId=${encodeURIComponent(studentId)}`),
  create: (studentId: string, data: NewReservation) =>
    http.post<Reservation>('/reservations', {
      ...data,
      studentId,
      status: 'PENDING' satisfies ReservationStatus,
      rejectReason: null,
      createdAt: new Date().toISOString(),
    }),
  updateStatus: (id: string, status: ReservationStatus, extra: Partial<Reservation> = {}) =>
    http.patch<Reservation>(`/reservations/${encodeURIComponent(id)}`, { ...extra, status }),
}
