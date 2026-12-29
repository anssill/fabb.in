import Link from 'next/link'
import { ChevronLeft, MessageCircle, Phone } from 'lucide-react'
import { ItemThumb } from '@/components/shared/ItemThumb'
import { whatsappPhone } from '@/lib/invoice'

interface Props {
  name: string
  phone: string
  bookingNumber: string
  status: string
  overdue: boolean
  pickupDate: string | null
  returnDate: string | null
  rentalDays: number
  image?: string | null
  children?: React.ReactNode
}

const chip = 'glass-press flex h-11 items-center gap-2 rounded-full border border-white/25 bg-black/40 px-4 text-[0.9375rem] font-medium text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.25)] backdrop-blur-md'
const day = (value: string | null) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '—'
const weekday = (value: string | null) => value ? new Date(value).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' }) : ''

/** Customer, status and dates at the top of a booking on phones and iPads. */
export function GlassBookingHero({ name, phone, bookingNumber, status, overdue, pickupDate, returnDate, rentalDays, image, children }: Props) {
  const whatsapp = whatsappPhone(phone)
  return <div className="hidden space-y-3 glass:block">
    <div className="glass-hero relative -mx-4 -mt-[calc(4.5rem+env(safe-area-inset-top))] flex min-h-[20rem] flex-col overflow-hidden rounded-b-[2.25rem] glass-scene p-4 text-white pad:mx-0 pad:rounded-[2.25rem] pad:min-h-[19rem]">
      <Link href="/bookings" aria-label="Back to bookings" className={`${chip} relative mt-[env(safe-area-inset-top)] w-11 justify-center px-0!`}><ChevronLeft className="size-5" /></Link>
      <div className="relative mt-5 flex items-start justify-between gap-4 [text-shadow:0_2px_14px_rgb(0_0_0/0.5)]">
        <div className="min-w-0"><h1 className="line-clamp-2 break-words text-[2rem] font-bold leading-tight tracking-tight">{name}</h1>
        <p className="mt-1 break-all">{bookingNumber}</p>
        <p className={`mt-3 inline-flex h-9 items-center rounded-full px-4 text-[0.9375rem] font-medium text-white [text-shadow:none] ${overdue ? 'bg-red-600' : 'glass-status'}`}>{overdue ? 'Overdue' : status}</p></div>
        {image && <ItemThumb src={image} className="size-32 rounded-[1.65rem] border border-white/30 shadow-xl" />}
      </div>
      <div className="relative mt-auto flex flex-wrap gap-2 pt-6">
        {phone && <a href={`tel:${phone}`} className={chip}><Phone className="size-4" />Call</a>}
        {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className={chip}><MessageCircle className="size-4" />WhatsApp</a>}
        {children}
      </div>
    </div>
    <div className="grid grid-cols-2 gap-3">
      {[['Pickup', pickupDate, weekday(pickupDate)], ['Return', returnDate, `${weekday(returnDate)}, ${rentalDays} day${rentalDays === 1 ? '' : 's'}`]].map(([label, value, note]) => <div key={label} className="glass-card px-4 py-3">
        <p className="text-sm text-muted-foreground">{label}</p><p className="text-2xl font-semibold tracking-tight">{day(value)}</p><p className="truncate text-sm text-muted-foreground">{note}</p>
      </div>)}
    </div>
  </div>
}
