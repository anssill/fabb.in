import Link from 'next/link'
import { ArrowDownLeft, ArrowUpRight, CalendarHeart, ChevronRight, TriangleAlert } from 'lucide-react'
import { ItemThumb } from '@/components/shared/ItemThumb'

/* eslint-disable @typescript-eslint/no-explicit-any */
const one = (value: any) => Array.isArray(value) ? value[0] : value
const money = (value: number) => `₹${value.toLocaleString('en-IN')}`
const WAITING = ['draft', 'quote', 'hold', 'confirmed']

/** The top of the phone and iPad home screen: what has to happen today. */
export function GlassToday({ today, pickups, returns, overdue, functions, out }: { today: string; out: number; pickups: any[]; returns: any[]; overdue: any[]; functions: any[] }) {
  const date = new Date(`${today}T12:00:00Z`)
  const waiting = pickups.filter(booking => WAITING.includes(booking.status))
  const toCollect = [...waiting, ...returns, ...overdue].reduce((sum, booking) => sum + Number(booking.balance_due ?? 0), 0)
  const next = waiting.find(booking => ['hold', 'confirmed'].includes(booking.status))
  const tiles = [['Pickups', waiting.length, 'pickups'], ['Returns', returns.length, 'returns'], ['Late', overdue.length, 'overdue'], ['Out', out, 'out']] as const

  return <section aria-label="Today" className="hidden gap-4 glass:grid split:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] split:items-start">
    <div className="space-y-4">
      <div className="glass-hero px-1">
        <p className="text-base text-muted-foreground">{date.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' })}</p>
        <h1 className="text-[2.75rem] font-bold leading-[1.05] tracking-[-0.035em] pad:text-[3.5rem]">{date.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' })}</h1>
      </div>
      <div className="glass-ink flex items-center justify-between gap-3 rounded-[1.65rem] p-4 pl-5 split:block split:p-6">
        <div className="min-w-0"><p className="text-sm opacity-70">To collect today</p><p className="truncate text-[2rem] font-semibold leading-tight tracking-tight split:text-5xl">{money(toCollect)}</p></div>
        <Link href={next ? waiting.length === 1 ? `/bookings/${next.id}/pickup` : '/bookings?view=pickups' : '/bookings/new'} className="glass-press grid h-13 shrink-0 place-items-center rounded-full bg-[#fff] px-6 text-base font-semibold text-[#1f2024] split:mt-8 split:h-14">{next ? 'Start pickup' : 'New booking'}</Link>
      </div>
      <div className="grid grid-cols-4 gap-2 pad:gap-3">
        {tiles.map(([label, count, view]) => <Link key={view} href={`/bookings?view=${view}`} aria-label={`${label}: ${count}`} className="glass-card glass-press px-3.5 py-3">
          <span className={`block text-2xl font-semibold tabular-nums tracking-tight ${view === 'overdue' && count > 0 ? 'text-red-700' : count ? '' : 'text-muted-foreground'}`}>{count}</span><span className="block text-[0.8125rem] text-muted-foreground">{label}</span>
        </Link>)}
      </div>
    </div>
    <div className="glass-stagger min-w-0 space-y-4">
      {overdue.length > 0 && <List title="Late returns" view="overdue" icon={TriangleAlert} rows={overdue} empty="" tone="text-red-700" />}
      <List title="Going out today" view="pickups" icon={ArrowUpRight} rows={pickups} empty="No pickups today" />
      <List title="Coming back today" view="returns" icon={ArrowDownLeft} rows={returns} empty="No returns today" />
      {functions.length > 0 && <List title="Functions today" icon={CalendarHeart} rows={functions} empty="" />}
    </div>
  </section>
}

function List({ title, view, icon: Icon, rows, empty, tone = '' }: { title: string; view?: string; icon: React.ElementType; rows: any[]; empty: string; tone?: string }) {
  return <div className="glass-card px-4 pb-2 pt-3">
    <div className="flex min-h-11 items-center justify-between"><h2 className={`flex items-center gap-2.5 text-[1.0625rem] font-semibold ${tone}`}><Icon className="size-[1.15rem]" />{title}</h2>
      {view && rows.length > 0 && <Link href={`/bookings?view=${view}`} className="flex h-11 items-center gap-0.5 text-sm text-muted-foreground">See all<ChevronRight className="size-4" /></Link>}</div>
    {rows.length ? <ul className="divide-y">{rows.slice(0, 6).map(booking => {
      const items = booking.booking_items ?? [], first = items[0], balance = Number(booking.balance_due ?? 0)
      const gone = !WAITING.includes(booking.status) && view === 'pickups'
      return <li key={booking.id}><Link href={`/bookings/${booking.id}`} className="glass-press flex min-h-16 items-center gap-3 py-2">
        <ItemThumb src={one(first?.item)?.cover_image_url} className="size-12 rounded-2xl" />
        <span className="min-w-0 flex-1"><span className="block truncate text-base font-medium">{one(booking.customer)?.name || 'Customer'}</span><span className="block truncate text-sm text-muted-foreground">{first ? `${first.item_name} · ${first.size ?? ''} × ${first.quantity}${items.length > 1 ? ` +${items.length - 1}` : ''}` : booking.booking_number}</span></span>
        {'balance_due' in booking && <span className={`shrink-0 text-sm font-medium ${gone ? 'text-muted-foreground' : balance > 0 ? 'text-red-700' : 'text-green-700'}`}>{gone ? 'Picked up' : balance > 0 ? `${money(balance)} due` : 'Paid'}</span>}
      </Link></li>
    })}</ul> : <p className="pb-4 pt-1 text-sm text-muted-foreground">{empty}</p>}
  </div>
}
