import { businessDate, isRentalOverdue } from '@/lib/business-date'

type Row = { status: string; pickup_date: string | null; return_date: string | null }

export const BOOKING_VIEWS = [
  { key: 'active', label: 'Active' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'pickups', label: 'Pickups today' },
  { key: 'returns', label: 'Returns today' },
  { key: 'upcoming', label: 'Not picked up' },
  { key: 'out', label: 'With customer' },
  { key: 'returned', label: 'Returned' },
  { key: 'closed', label: 'Closed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'all', label: 'All' },
] as const
export type BookingView = (typeof BOOKING_VIEWS)[number]['key']

const WAITING = ['draft', 'quote', 'hold', 'confirmed']
const OUT = ['picked_up', 'partially_returned']
const onDay = (value: string | null, day: string) => !!value && value.slice(0, 10) === day

/** Whether a booking belongs to one of the everyday lists on phones and iPads. */
export function inBookingView(row: Row, view: BookingView, today = businessDate()): boolean {
  switch (view) {
    case 'active': return !['closed', 'cancelled'].includes(row.status)
    case 'overdue': return isRentalOverdue(row.status, row.return_date, today)
    case 'pickups': return WAITING.includes(row.status) && onDay(row.pickup_date, today)
    case 'returns': return OUT.includes(row.status) && onDay(row.return_date, today)
    case 'upcoming': return WAITING.includes(row.status)
    case 'out': return OUT.includes(row.status)
    case 'all': return true
    default: return row.status === view
  }
}
