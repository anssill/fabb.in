import Link from 'next/link'
import { ArrowDownLeft, ArrowUpRight, CalendarHeart, ChevronRight, TriangleAlert } from 'lucide-react'
import { ItemThumb } from '@/components/shared/ItemThumb'

/* eslint-disable @typescript-eslint/no-explicit-any */
const one = (value: any) => Array.isArray(value) ? value[0] : value
const money = (value: number) => `₹${value.toLocaleString('en-IN')}`
const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`
const WAITING = ['draft', 'quote', 'hold', 'confirmed']

/** The top of the phone and iPad home screen: what has to happen today. */
export function GlassToday({ today, pickups, returns, overdue, functions }: { today: string; pickups: any[]; returns: any[]; overdue: any[]; functions: any[] }) {
  const date = new Date(`${today}T12:00:00Z`)
  const waiting = pickups.filter(booking => WAITING.includes(booking.status))
  const toCollect = [...waiting, ...returns, ...overdue].reduce((sum, booking) => sum + Number(booking.balance_due ?? 0), 0)
  const next = waiting.find(booking => ['hold', 'confirmed'].includes(booking.status))
  const chips = [['Pickups', waiting.length, 'pickups'], ['Returns', returns.length, 'returns'], ['Overdue', overdue.length, 'overdue'], ['With customer', null, 'out']] as const

  return <section aria-label="Today" className="hidden gap-4 glass:grid split:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
    <div className="glass-hero -mx-4 -mt-[calc(4.5rem+env(safe-area-inset-top))] flex min-h-[25rem] flex-col overflow-hidden rounded-b-[2.25rem] bg-[#1a0f0c] bg-[url('/images/glass/drape.jpg')] bg-cover bg-center px-4 pb-5 pt-[calc(6rem+env(safe-area-inset-top))] text-white pad:mx-0 pad:rounded-[2.25rem] split:min-h-[calc(100dvh-1.5rem)]">
      <div className="my-auto py-6 text-center [text-shadow:0_2px_18px_rgb(0_0_0/0.45)]">
        <p className="text-2xl">{date.toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' })}</p>
        <h1 className="text-[4rem] font-bold uppercase leading-none tracking-tight split:text-[5rem]">{date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</h1>
        <p className="mt-2 text-lg">{plural(waiting.length, 'pickup')}, {plural(returns.length, 'return')}</p>
      </div>
      <div className="glass-scroll -mx-4 mb-4 flex gap-2 overflow-x-auto px-4">
        {chips.map(([label, count, view]) => <Link key={view} href={`/bookings?view=${view}`} className="glass-press flex h-11 shrink-0 items-center rounded-full border border-white/25 bg-black/35 px-4 text-[0.9375rem] font-medium shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] backdrop-blur-md">{label}{count === null ? '' : ` ${count}`}</Link>)}
      </div>
      <div className="flex items-center justify-between gap-3 rounded-[1.65rem] border border-white/20 bg-black/40 p-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.22)] backdrop-blur-xl">
        <div className="min-w-0"><p className="text-sm text-white/80">To collect</p><p className="truncate text-2xl font-semibold">{money(toCollect)}</p></div>
        <Link href={next ? waiting.length === 1 ? `/bookings/${next.id}/pickup` : '/bookings?view=pickups' : '/bookings/new'} className="glass-press grid h-14 shrink-0 place-items-center rounded-full bg-[#4f46e5] px-7 text-base font-semibold text-white">{next ? 'Start pickup' : 'New booking'}</Link>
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
      const out = !WAITING.includes(booking.status) && view === 'pickups'
      return <li key={booking.id}><Link href={`/bookings/${booking.id}`} className="glass-press flex min-h-16 items-center gap-3 py-2">
        <ItemThumb src={one(first?.item)?.cover_image_url} className="size-12 rounded-2xl" />
        <span className="min-w-0 flex-1"><span className="block truncate text-base font-medium">{one(booking.customer)?.name || 'Customer'}</span><span className="block truncate text-sm text-muted-foreground">{first ? `${first.item_name} · ${first.size ?? ''} × ${first.quantity}${items.length > 1 ? ` +${items.length - 1}` : ''}` : booking.booking_number}</span></span>
        {'balance_due' in booking && <span className={`shrink-0 text-sm font-medium ${out ? 'text-muted-foreground' : balance > 0 ? 'text-red-700' : 'text-green-700'}`}>{out ? 'Picked up' : balance > 0 ? `${money(balance)} due` : 'Paid'}</span>}
      </Link></li>
    })}</ul> : <p className="pb-4 pt-1 text-sm text-muted-foreground">{empty}</p>}
  </div>
}
