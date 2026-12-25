// Domain types shared by the service layer, stores and views.
// They mirror the entities in PROPOSAL.md section 6.

export type Role = 'STUDENT' | 'STAFF' | 'ADMIN'
export type EquipmentStatus = 'ACTIVE' | 'MAINTENANCE' | 'ARCHIVED'
export type ReservationStatus =
  'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED' | 'CHECKED_OUT' | 'RETURNED'

export interface User {
  id: string
  email: string
  name: string
  studentId: string | null
  role: Role
  isActive: boolean
}

export interface Lab {
  id: string
  name: string
  building: string
  room: string
}

export interface Equipment {
  id: string
  labId: string
  name: string
  category: string
  description: string
  totalUnits: number
  status: EquipmentStatus
}

/** Body for creating or editing equipment (FR3). */
export type EquipmentInput = Omit<Equipment, 'id'>

/** Body for creating or editing a lab (FR11). */
export type LabInput = Omit<Lab, 'id'>

export interface ReservationItem {
  equipmentId: string
  quantity: number
}

export interface Reservation {
  id: string
  studentId: string
  startAt: string // ISO 8601, UTC
  endAt: string
  purpose: string
  status: ReservationStatus
  rejectReason: string | null
  items: ReservationItem[]
  createdAt: string
  pickedUpAt?: string
  returnedAt?: string
  returnCondition?: 'OK' | 'DAMAGED'
  returnNote?: string
}

export interface NewReservation {
  startAt: string
  endAt: string
  purpose: string
  items: ReservationItem[]
}

/** Status of an async request, used by every store for loading / empty / error states. */
export type LoadStatus = 'idle' | 'loading' | 'success' | 'error'
