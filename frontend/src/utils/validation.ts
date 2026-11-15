// Client-side validation for the reservation form (US4 acceptance criteria).
// The NestJS DTOs will enforce the same rules on the server.

export const RULES = {
  minQuantity: 1,
  maxQuantity: 5,
  purposeMin: 10,
  purposeMax: 300,
  minLeadHours: 1,
  maxDays: 7,
  rejectReasonMin: 5,
  rejectReasonMax: 200,
} as const

export interface ReservationFormValues {
  start: string // datetime-local value
  end: string
  purpose: string
  items: { equipmentId: string; quantity: number }[]
}

export type ReservationFormErrors = Partial<
  Record<'start' | 'end' | 'purpose' | 'items', string>
> & {
  itemErrors?: Record<number, string>
}

export function validateReservation(
  values: ReservationFormValues,
  now: Date = new Date(),
): ReservationFormErrors {
  const errors: ReservationFormErrors = {}

  const start = values.start ? new Date(values.start) : null
  const end = values.end ? new Date(values.end) : null

  if (!start || Number.isNaN(start.getTime())) {
    errors.start = 'Choose a start date and time'
  } else if (start.getTime() < now.getTime() + RULES.minLeadHours * 3_600_000) {
    errors.start = `Start must be at least ${RULES.minLeadHours} hour from now`
  }

  if (!end || Number.isNaN(end.getTime())) {
    errors.end = 'Choose an end date and time'
  } else if (start && end <= start) {
    errors.end = 'End must be after the start'
  } else if (start && end.getTime() - start.getTime() > RULES.maxDays * 24 * 3_600_000) {
    errors.end = `A reservation can last at most ${RULES.maxDays} days`
  }

  const purpose = values.purpose.trim()
  if (purpose.length < RULES.purposeMin) {
    errors.purpose = `Purpose must be at least ${RULES.purposeMin} characters (${purpose.length} now)`
  } else if (purpose.length > RULES.purposeMax) {
    errors.purpose = `Purpose must be at most ${RULES.purposeMax} characters`
  }

  if (values.items.length === 0) {
    errors.items = 'Add at least one item'
  }
  const itemErrors: Record<number, string> = {}
  const seen = new Set<string>()
  values.items.forEach((item, index) => {
    if (!item.equipmentId) {
      itemErrors[index] = 'Choose an item'
    } else if (seen.has(item.equipmentId)) {
      itemErrors[index] = 'This item is already in the list'
    } else if (
      !Number.isInteger(item.quantity) ||
      item.quantity < RULES.minQuantity ||
      item.quantity > RULES.maxQuantity
    ) {
      itemErrors[index] = `Quantity must be ${RULES.minQuantity}–${RULES.maxQuantity}`
    }
    seen.add(item.equipmentId)
  })
  if (Object.keys(itemErrors).length > 0) errors.itemErrors = itemErrors

  return errors
}

export function hasErrors(errors: ReservationFormErrors): boolean {
  return Object.keys(errors).length > 0
}

export function validateEmail(email: string): string | undefined {
  if (!email.trim()) return 'Email is required'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return 'Enter a valid email address'
  return undefined
}

// ---- Register (FR2) ----

export interface RegisterValues {
  email: string
  name: string
  studentId: string
  password: string
}
export type RegisterErrors = Partial<Record<keyof RegisterValues, string>>

export function validateName(name: string): string | undefined {
  const n = name.trim()
  if (n.length < 2 || n.length > 50) return 'Name must be 2–50 characters'
  return undefined
}

export function validatePassword(password: string): string | undefined {
  return password.length < 8 ? 'Password must be at least 8 characters' : undefined
}

export function validateRegister(v: RegisterValues): RegisterErrors {
  const errors: RegisterErrors = {}
  const email = validateEmail(v.email)
  if (email) errors.email = email
  const name = validateName(v.name)
  if (name) errors.name = name
  if (!/^e20\d{5,6}$/i.test(v.studentId.trim()))
    errors.studentId = 'Student ID must look like e20210001'
  const password = validatePassword(v.password)
  if (password) errors.password = password
  return errors
}

// ---- Equipment (FR3) ----

export interface EquipmentValues {
  name: string
  category: string
  labId: string
  totalUnits: number
  description: string
}
export type EquipmentErrors = Partial<Record<keyof EquipmentValues, string>>

export function validateEquipment(v: EquipmentValues): EquipmentErrors {
  const errors: EquipmentErrors = {}
  const name = v.name.trim()
  if (name.length < 2 || name.length > 100) errors.name = 'Name must be 2–100 characters'
  if (!v.category.trim()) errors.category = 'Category is required'
  if (!v.labId) errors.labId = 'Choose a lab'
  if (!Number.isInteger(v.totalUnits) || v.totalUnits < 1 || v.totalUnits > 100) {
    errors.totalUnits = 'Total units must be 1–100'
  }
  return errors
}

// ---- Lab (FR11) ----

export function validateLabName(name: string): string | undefined {
  const n = name.trim()
  if (n.length < 2 || n.length > 50) return 'Lab name must be 2–50 characters'
  return undefined
}
