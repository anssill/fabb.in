'use client'

import { useState } from 'react'
import { DayStrip } from '@/components/shared/DayStrip'
import { AppleDatePicker } from '@/components/shared/AppleDatePicker'
import { updateBookingDate } from '@/lib/native-date'
import { CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CalendarDays, Calendar as CalendarIcon } from 'lucide-react'
import type { BookingDates } from '../page'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { format } from 'date-fns'
import { cn } from '@/lib/utils'
import { calculateBillableRentalDays } from '@/lib/booking-utils'

interface Props {
  dates: BookingDates
  setDates: (d: BookingDates) => void
}

export function DatesStep({ dates, setDates }: Props) {
  const [isEventOpen, setIsEventOpen] = useState(false)
  const [isFittingOpen, setIsFittingOpen] = useState(false)
  const [isPickupOpen, setIsPickupOpen] = useState(false)
  const [isReturnOpen, setIsReturnOpen] = useState(false)

  // Local timezone-safe parsing to prevent day shifting
  const parseLocalDate = (dateStr: string | undefined | null): Date | undefined => {
    if (!dateStr) return undefined
    const [year, month, day] = dateStr.split('-').map(Number)
    return new Date(year, month - 1, day)
  }

  // Local timezone-safe formatting to YYYY-MM-DD
  const formatLocalDate = (date: Date | undefined): string => {
    if (!date) return ''
    const yyyy = date.getFullYear()
    const mm = String(date.getMonth() + 1).padStart(2, '0')
    const dd = String(date.getDate()).padStart(2, '0')
    return `${yyyy}-${mm}-${dd}`
  }

  const todayDate = new Date()
  todayDate.setHours(0, 0, 0, 0)

  const isEventDisabled = (date: Date) => {
    return date < todayDate
  }

  const isFittingDisabled = (date: Date) => {
    if (date < todayDate) return true
    if (dates.pickup_date) {
      const pickup = parseLocalDate(dates.pickup_date)
      if (pickup && date > pickup) return true
    }
    return false
  }

  const isPickupDisabled = (date: Date) => {
    if (date < todayDate) return true
    if (dates.event_date) {
      const event = parseLocalDate(dates.event_date)
      if (event && date > event) return true
    }
    return false
  }

  const isReturnDisabled = (date: Date) => {
    const minDate = dates.pickup_date ? parseLocalDate(dates.pickup_date) : todayDate
    return !minDate || date < minDate
  }

  const rentalDays = dates.pickup_date && dates.return_date
    ? calculateBillableRentalDays(dates.pickup_date, dates.return_date)
    : 0

  return (
    <>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-primary" />
          Schedule Dates
        </CardTitle>
        <CardDescription>Set event, pickup, and return dates for this booking</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="order-taken-by">Order taken by</Label>
          <Input id="order-taken-by" value={dates.order_taken_by ?? ''} maxLength={120}
            onChange={event => setDates({ ...dates, order_taken_by: event.target.value })}
            placeholder="Name of the person taking this order" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 glass:grid-cols-1!">
          <div className="min-w-0 space-y-2 flex flex-col">
            <Label htmlFor="booking-event_date" className="mb-1">Event date *</Label>
            <DayStrip label="Event date" value={dates.event_date || ''} min={formatLocalDate(todayDate)} onChange={value => setDates(updateBookingDate(dates, 'event_date', value))} />
            <AppleDatePicker id="booking-event_date" label="Event date" value={dates.event_date || ''} min={formatLocalDate(todayDate)} required
              onChange={value => setDates(updateBookingDate(dates, 'event_date', value))}>
            <Popover open={isEventOpen} onOpenChange={setIsEventOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal border-input focus:ring-1 focus:ring-ring focus:border-ring rounded-lg h-10 px-3",
                    !dates.event_date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                  {dates.event_date ? (
                    format(parseLocalDate(dates.event_date)!, "PPP")
                  ) : (
                    <span>Pick event date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={parseLocalDate(dates.event_date)}
                  onSelect={(date) => {
                    if (date) {
                      setDates(updateBookingDate(dates, 'event_date', formatLocalDate(date)))
                      setIsEventOpen(false)
                    }
                  }}
                  disabled={isEventDisabled}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            </AppleDatePicker>
            <p className="text-xs text-muted-foreground">The day of the event / function</p>
          </div>

          <div className="min-w-0 space-y-2 flex flex-col">
            <Label htmlFor="booking-fitting_date" className="mb-1">Fitting date <span className="text-muted-foreground">(optional)</span></Label>
            <AppleDatePicker id="booking-fitting_date" label="Fitting date" value={dates.fitting_date || ''} min={formatLocalDate(todayDate)} max={dates.pickup_date || undefined}
              onChange={value => setDates(updateBookingDate(dates, 'fitting_date', value))}>
            <Popover open={isFittingOpen} onOpenChange={setIsFittingOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal border-input focus:ring-1 focus:ring-ring focus:border-ring rounded-lg h-10 px-3",
                    !dates.fitting_date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                  {dates.fitting_date ? (
                    format(parseLocalDate(dates.fitting_date)!, "PPP")
                  ) : (
                    <span>Pick fitting date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={parseLocalDate(dates.fitting_date)}
                  onSelect={(date) => {
                    setDates(updateBookingDate(dates, 'fitting_date', formatLocalDate(date)))
                    setIsFittingOpen(false)
                  }}
                  disabled={isFittingDisabled}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            </AppleDatePicker>
            <p className="text-xs text-muted-foreground">If customer wants a trial fit</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 glass:grid-cols-1!">
          <div className="min-w-0 space-y-2 flex flex-col">
            <Label htmlFor="booking-pickup_date" className="mb-1">Pickup date *</Label>
            <DayStrip label="Pickup date" value={dates.pickup_date || ''} min={formatLocalDate(todayDate)} max={dates.event_date || undefined} onChange={value => setDates(updateBookingDate(dates, 'pickup_date', value))} />
            <AppleDatePicker id="booking-pickup_date" label="Pickup date" value={dates.pickup_date || ''} min={formatLocalDate(todayDate)} max={dates.event_date || undefined} required
              onChange={value => setDates(updateBookingDate(dates, 'pickup_date', value))}>
            <Popover open={isPickupOpen} onOpenChange={setIsPickupOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal border-input focus:ring-1 focus:ring-ring focus:border-ring rounded-lg h-10 px-3",
                    !dates.pickup_date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                  {dates.pickup_date ? (
                    format(parseLocalDate(dates.pickup_date)!, "PPP")
                  ) : (
                    <span>Pick pickup date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={parseLocalDate(dates.pickup_date)}
                  onSelect={(date) => {
                    if (date) {
                      setDates(updateBookingDate(dates, 'pickup_date', formatLocalDate(date)))
                      setIsPickupOpen(false)
                    }
                  }}
                  disabled={isPickupDisabled}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            </AppleDatePicker>
            <p className="text-xs text-muted-foreground">When the customer collects the items</p>
          </div>

          <div className="min-w-0 space-y-2 flex flex-col">
            <Label htmlFor="booking-return_date" className="mb-1">Return date *</Label>
            <DayStrip label="Return date" value={dates.return_date || ''} min={dates.pickup_date || formatLocalDate(todayDate)} onChange={value => setDates(updateBookingDate(dates, 'return_date', value))} />
            <AppleDatePicker id="booking-return_date" label="Return date" value={dates.return_date || ''} min={dates.pickup_date || formatLocalDate(todayDate)} required
              onChange={value => setDates(updateBookingDate(dates, 'return_date', value))}>
            <Popover open={isReturnOpen} onOpenChange={setIsReturnOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-full justify-start text-left font-normal border-input focus:ring-1 focus:ring-ring focus:border-ring rounded-lg h-10 px-3",
                    !dates.return_date && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                  {dates.return_date ? (
                    format(parseLocalDate(dates.return_date)!, "PPP")
                  ) : (
                    <span>Pick return date</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={parseLocalDate(dates.return_date)}
                  onSelect={(date) => {
                    if (date) {
                      setDates(updateBookingDate(dates, 'return_date', formatLocalDate(date)))
                      setIsReturnOpen(false)
                    }
                  }}
                  disabled={isReturnDisabled}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            </AppleDatePicker>
            <p className="text-xs text-muted-foreground">When items should be returned</p>
          </div>
        </div>

        {rentalDays > 0 && (
          <div className="p-3 bg-muted border border-border text-foreground rounded-lg">
            <p className="text-sm font-medium">
              <span className="font-semibold text-primary">{rentalDays} day{rentalDays !== 1 ? 's' : ''}</span> rental period
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 glass:grid-cols-1!">
          <div className="space-y-2">
            <Label>Occasion <span className="text-muted-foreground">(optional)</span></Label>
            <Input
              value={dates.occasion || ''}
              onChange={(e) => setDates({ ...dates, occasion: e.target.value })}
              placeholder="Wedding, Birthday, etc."
            />
          </div>
          <div className="space-y-2">
            <Label>Booking source</Label>
            <Select
              value={dates.booking_source || 'walk_in'}
              onValueChange={(v) => setDates({ ...dates, booking_source: v as BookingDates['booking_source'] })}
            >
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="walk_in">Walk-in</SelectItem>
                <SelectItem value="phone">Phone</SelectItem>
                <SelectItem value="whatsapp">WhatsApp</SelectItem>
                <SelectItem value="referral">Referral</SelectItem>
                <SelectItem value="repeat">Repeat Customer</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label>Notes <span className="text-muted-foreground">(optional)</span></Label>
          <textarea
            className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm min-h-[80px] placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring focus:border-ring"
            value={dates.notes || ''}
            onChange={(e) => setDates({ ...dates, notes: e.target.value })}
            placeholder="Alteration notes or other rental instructions"
          />
        </div>
      </CardContent>
    </>
  )
}
