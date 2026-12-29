'use client'

import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { useAppStore } from '@/lib/store'
import { SPLIT_QUERY, useMedia } from '@/lib/use-media'
import type { BookingView } from '@/lib/booking-views'
import { GlassBookings } from './GlassBookings'
import { useBookings } from './use-bookings'

/** On a wide iPad an open booking keeps the booking list beside it. Everywhere else this adds nothing. */
export function BookingSplit({ children }: { children: React.ReactNode }) {
  const wide = useMedia(SPLIT_QUERY)
  const id = usePathname().match(/^\/bookings\/([0-9a-f-]{36})$/i)?.[1]
  const open = wide && !!id
  return <div className={open ? 'grid grid-cols-[22.5rem_minmax(0,1fr)] items-start gap-4' : undefined}>
    {open && <aside className="glass-scroll sticky top-4 -m-1 -mt-15 h-[calc(100dvh-1.5rem)] overflow-y-auto p-1"><h2 className="mb-3 flex h-11 items-center text-[1.375rem] font-bold tracking-tight">Bookings</h2><SplitList currentId={id} /></aside>}
    <div className="min-w-0">{children}</div>
  </div>
}

function SplitList({ currentId }: { currentId: string }) {
  const businessId = useAppStore(state => state.staff?.business_id)
  const branchId = useAppStore(state => state.activeBranch?.id)
  const [search, setSearch] = useState('')
  const [view, setView] = useState<BookingView>('active')
  // Reloads when another booking opens, so a finished pickup or payment shows here too.
  const list = useBookings({ businessId, branchId, search, version: currentId })
  return <GlassBookings {...list} search={search} setSearch={setSearch} view={view} setView={setView} currentId={currentId} />
}
