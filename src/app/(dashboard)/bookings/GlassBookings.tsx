'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { Search, Shirt } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { isRentalOverdue } from '@/lib/business-date'
import { BOOKING_VIEWS, inBookingView, type BookingView } from '@/lib/booking-views'
import { ItemThumb } from '@/components/shared/ItemThumb'

/* eslint-disable @typescript-eslint/no-explicit-any */
const day = (value: string | null) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—'
const money = (value: unknown) => `₹${Number(value ?? 0).toLocaleString('en-IN')}`
const one = (value: any) => Array.isArray(value) ? value[0] : value
const DONE: Record<string, string> = { returned: 'Returned', closed: 'Closed', cancelled: 'Cancelled' }

interface Props {
  bookings: any[]
  loading: boolean
  error: string
  retry: () => void
  search: string
  setSearch: (value: string) => void
  view: BookingView
  setView: (view: BookingView) => void
  autoFocus?: boolean
  currentId?: string
}

/** Booking list for phones and iPads; also the left-hand list beside a booking on a wide iPad. */
export function GlassBookings({ bookings, loading, error, retry, search, setSearch, view, setView, autoFocus, currentId }: Props) {
  const counts = useMemo(() => Object.fromEntries(BOOKING_VIEWS.map(({ key }) => [key, bookings.filter(row => inBookingView(row, key)).length])), [bookings])
  // A search looks through every booking, whichever list is open.
  const rows = useMemo(() => search.trim() ? bookings : bookings.filter(row => inBookingView(row, view)), [bookings, view, search])

  return <div className="space-y-3">
    <label className="glass-card flex h-13 items-center gap-3 rounded-full! px-5">
      <Search className="size-[1.15rem] shrink-0 text-muted-foreground" />
      <input type="search" autoFocus={autoFocus} value={search} onChange={event => setSearch(event.target.value)} aria-label="Search bookings" placeholder="Name, phone or bill number" className="h-full min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-muted-foreground" />
    </label>
    {!search.trim() && <div role="group" aria-label="Which bookings" className={`glass-scroll flex gap-2 overflow-x-auto py-1 ${currentId ? '' : '-mx-4 px-4 pad:mx-0 pad:px-0'}`}>
      {BOOKING_VIEWS.map(({ key, label }) => <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}
        className={`glass-press h-11 shrink-0 rounded-full px-4 text-[0.9375rem] font-medium ${view === key ? 'bg-[#4f46e5] text-white' : 'glass-tile rounded-full!'}`}>{label}{counts[key] ? ` ${counts[key]}` : ''}</button>)}
    </div>}
    {error ? <div role="alert" className="glass-card space-y-3 p-6 text-center text-sm text-destructive"><p>{error}</p><Button variant="outline" onClick={retry}>Retry</Button></div>
      : loading && !bookings.length ? <div role="status" aria-label="Loading bookings" className="animate-pulse space-y-3">{[0, 1, 2, 3, 4].map(row => <div key={row} className="glass-card h-24" />)}</div>
      : !rows.length ? <div className="glass-card px-6 py-14 text-center"><Shirt className="mx-auto mb-3 size-7 text-muted-foreground" /><p className="font-medium">{search.trim() ? 'No bookings match your search' : 'Nothing here right now'}</p></div>
      : <ul key={view} className={`glass-stagger grid grid-cols-1 gap-3 ${loading ? 'opacity-60' : ''} ${currentId ? '' : 'split:grid-cols-2'}`}>{rows.map(booking => {
        const customer = one(booking.customer), items = booking.booking_items ?? [], first = items[0]
        const late = isRentalOverdue(booking.status, booking.return_date)
        const out = ['picked_up', 'partially_returned'].includes(booking.status)
        const balance = Number(booking.balance_due ?? 0)
        return <li key={booking.id} className="[contain-intrinsic-size:auto_6.25rem] [content-visibility:auto]">
          <Link href={`/bookings/${booking.id}`} aria-current={booking.id === currentId ? 'true' : undefined}
            className={`glass-card glass-press flex items-center gap-3 p-3.5 ${booking.id === currentId ? 'outline-2 -outline-offset-2 outline-foreground' : ''}`}>
            <ItemThumb src={one(first?.item)?.cover_image_url} className="size-16" />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2"><p className="truncate text-[1.0625rem] font-semibold">{customer?.name || 'Unknown'}</p><p className="shrink-0 font-semibold">{money(booking.total_amount)}</p></div>
              <p className="truncate text-sm text-muted-foreground">{booking.booking_number}{booking.physical_bill_number ? ` · Bill ${booking.physical_bill_number}` : ''}{first ? ` · ${first.item_name}${items.length > 1 ? ` +${items.length - 1}` : ''}` : ''}</p>
              <div className="mt-0.5 flex items-baseline justify-between gap-2 text-sm">
                <p className="truncate">{DONE[booking.status] ? <span className="text-muted-foreground">{DONE[booking.status]} · {day(booking.pickup_date)} – {day(booking.return_date)}</span>
                  : late ? <><span className="font-medium text-red-700">Late</span> <span className="text-muted-foreground">due {day(booking.return_date)}</span></>
                  : out ? <><span className="font-medium">Return</span> <span className="text-muted-foreground">{day(booking.return_date)}</span></>
                  : <><span className="font-medium text-blue-700">Pickup</span> <span className="text-muted-foreground">{day(booking.pickup_date)} – {day(booking.return_date)}</span></>}</p>
                {booking.status !== 'cancelled' && <p className={`shrink-0 font-medium ${balance > 0 ? 'text-red-700' : 'text-green-700'}`}>{balance > 0 ? `${money(balance)} due` : 'Paid'}</p>}
              </div>
            </div>
          </Link>
        </li>
      })}</ul>}
  </div>
}
