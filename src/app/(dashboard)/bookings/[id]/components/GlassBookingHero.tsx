import Link from 'next/link'
import { ArrowRight, ChevronLeft, MessageCircle, Phone } from 'lucide-react'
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

const day = (value: string | null) => value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }) : '—'
const weekday = (value: string | null) => value ? new Date(value).toLocaleDateString('en-IN', { weekday: 'long', timeZone: 'UTC' }) : ''

/** Customer, status and dates at the top of a booking on phones and iPads. */
export function GlassBookingHero({ name, phone, bookingNumber, status, overdue, pickupDate, returnDate, rentalDays, image, children }: Props) {
  const whatsapp = whatsappPhone(phone)
  return <div className="hidden space-y-3 glass:block">
    <Link href="/bookings" aria-label="Back to bookings" className="glass-back glass-press relative z-40 -mt-[3.75rem]! pad:-mt-16! grid size-11 place-items-center rounded-full"><ChevronLeft className="size-5" /></Link>
    <div className="glass-hero flex items-center gap-4 px-1">
      {image && <ItemThumb src={image} className="size-24 rounded-[1.5rem]" />}
      <div className="min-w-0 flex-1">
        <h1 className="line-clamp-2 break-words text-[1.875rem] font-bold leading-[1.1] tracking-[-0.03em]">{name}</h1>
        <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1.5"><span className={`inline-flex h-7 items-center rounded-full px-3 text-sm font-medium ${overdue ? 'bg-red-600 text-white' : 'glass-ink'}`}>{overdue ? 'Overdue' : status}</span><span className="break-all text-[0.9375rem] text-muted-foreground">{bookingNumber}</span></div>
      </div>
    </div>
    <div className="booking-quick flex gap-2">
      {phone && <a href={`tel:${phone}`} className="glass-card glass-press"><Phone className="size-5" />Call</a>}
      {whatsapp && <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noopener noreferrer" className="glass-card glass-press"><MessageCircle className="size-5" />WhatsApp</a>}
      {children}
    </div>
    <div className="glass-card grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3.5">
      <div className="min-w-0"><p className="text-sm text-muted-foreground">Pickup</p><p className="text-xl font-semibold tracking-tight">{day(pickupDate)}</p><p className="truncate text-sm text-muted-foreground">{weekday(pickupDate)}</p></div>
      <p className="glass-tile flex h-8 items-center gap-1 rounded-full! px-3 text-sm font-medium">{rentalDays} day{rentalDays === 1 ? '' : 's'}<ArrowRight className="size-3.5" /></p>
      <div className="min-w-0 text-right"><p className="text-sm text-muted-foreground">Return</p><p className="text-xl font-semibold tracking-tight">{day(returnDate)}</p><p className="truncate text-sm text-muted-foreground">{weekday(returnDate)}</p></div>
    </div>
  </div>
}
