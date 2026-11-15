// All times are stored in UTC and shown in Phnom Penh time (NFR11).
const TIME_ZONE = 'Asia/Phnom_Penh'

const dateTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: TIME_ZONE,
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso))
}

export function formatWindow(startIso: string, endIso: string): string {
  return `${formatDateTime(startIso)} → ${formatDateTime(endIso)}`
}

export function hoursBetween(fromIso: string, to: Date = new Date()): number {
  return Math.floor((to.getTime() - new Date(fromIso).getTime()) / 3_600_000)
}

/** Value for an <input type="datetime-local"> in the browser's local time. */
export function toLocalInputValue(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

/** A sensible default window: tomorrow 08:00 to 17:00 (browser time). */
export function defaultWindow(): { start: string; end: string } {
  const start = new Date()
  start.setDate(start.getDate() + 1)
  start.setHours(8, 0, 0, 0)
  const end = new Date(start)
  end.setHours(17)
  return { start: toLocalInputValue(start), end: toLocalInputValue(end) }
}
