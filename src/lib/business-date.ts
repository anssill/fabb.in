const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' })

/** Calendar day (YYYY-MM-DD) in India, whatever the device or server time zone. */
export function businessDate(value: string | Date = new Date()): string {
  return formatter.format(new Date(value))
}

/** A rental is overdue only after its return day has ended in India. */
export function isRentalOverdue(status: string, returnDate: string | null, today = businessDate()): boolean {
  return !!returnDate && ['picked_up', 'partially_returned'].includes(status) && returnDate.slice(0, 10) < today
}

/** The UTC instant at which an Indian calendar day starts. */
export const businessDayStart = (day: string) => new Date(`${day}T00:00:00+05:30`)

export function addDays(day: string, count: number): string {
  const date = new Date(`${day}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + count)
  return date.toISOString().slice(0, 10)
}

/** First day of the month that is `offset` months away from the given day. */
export function monthStart(day: string, offset = 0): string {
  return new Date(Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1 + offset, 1)).toISOString().slice(0, 10)
}
