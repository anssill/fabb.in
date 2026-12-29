'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { safeJsonParse } from '@/lib/api-utils'
import { AddPaymentDialog } from './AddPaymentDialog'
import type { BookingActionsProps } from './BookingActions'
import { SettleDepositDialog } from './SettleDepositDialog'

/** Balance and the next step, always within thumb reach on phones and iPads. */
export function BookingBar({ booking, canPay }: BookingActionsProps & { canPay: boolean }) {
  const router = useRouter()
  const [closing, setClosing] = useState(false)
  const deposit = Number(booking.deposit_amount)
  const finished = ['closed', 'cancelled'].includes(booking.status)
  const settle = deposit > 0 && ['returned', 'closed', 'cancelled'].includes(booking.status)
  if (finished && !settle) return null

  const close = async () => {
    setClosing(true)
    try {
      const response = await fetch(`/api/bookings/${booking.id}/status`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'closed' }) })
      if (!response.ok) throw new Error((await safeJsonParse(response)).error || 'Could not close the booking')
      toast.success('Booking closed')
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not close the booking')
    } finally { setClosing(false) }
  }
  const step = ['hold', 'confirmed'].includes(booking.status) ? ['Process pickup', 'pickup'] : ['picked_up', 'partially_returned'].includes(booking.status) ? ['Process return', 'return'] : null

  return <div className="glass-bar glass-float hidden items-center justify-between gap-2 p-3 pl-5 max-sm:pl-4 glass:flex">
    <div className="min-w-0"><p className="text-sm text-muted-foreground">{settle ? 'Deposit held' : 'Balance'}</p><p className="truncate text-xl font-semibold tracking-tight">₹{(settle ? deposit : booking.balance_due).toLocaleString('en-IN')}</p></div>
    <div className="booking-bar flex shrink-0 items-center gap-2">
      {canPay && !finished && !settle && <AddPaymentDialog short bookingId={booking.id} balanceDue={booking.balance_due} depositAmount={booking.deposit_amount} />}
      {settle ? <SettleDepositDialog bookingId={booking.id} held={deposit} />
        : step ? <Button asChild className="px-5 text-base font-semibold"><Link href={`/bookings/${booking.id}/${step[1]}`}>{step[0]}</Link></Button>
        : booking.status === 'returned' ? <Button disabled={closing} onClick={close} className="px-5 text-base font-semibold">{closing ? 'Closing…' : 'Close booking'}</Button> : null}
    </div>
  </div>
}
