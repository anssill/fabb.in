'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Slider } from '@/components/ui/slider'
import { Separator } from '@/components/ui/separator'
import { useAppStore } from '@/lib/store'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'sonner'
import { Save } from 'lucide-react'
import { MAX_RATE, PIECES, personRates, validRate, type PersonRates } from '@/lib/size-sheet'
import { BookingNumberingSettings } from './BookingNumberingSettings'

export function BookingRulesClient() {
  const branch = useAppStore(state => state.activeBranch)
  if (!branch) return <p className="text-sm text-muted-foreground">Loading branch settings...</p>
  return <div className="space-y-6"><BookingNumberingSettings key={branch.id} branchId={branch.id} branchPrefix={branch.prefix} /><BookingRulesClientForm key={branch.id} /></div>
}

function BookingRulesClientForm() {
  const { activeBranch, setBranches, branches } = useAppStore()
  const supabase = createClient()

  const settings = (activeBranch?.settings as any) || {}
  const [isSaving, setIsSaving] = useState(false)

  const [advancePct, setAdvancePct] = useState<number>(settings.min_advance_pct ?? 30)
  const [depositPct, setDepositPct] = useState<number>(settings.deposit_default_pct ?? 20)
  const [maxBookingWindow, setMaxBookingWindow] = useState<number>(settings.max_booking_window ?? 180)
  const [minRentalDays, setMinRentalDays] = useState<number>(settings.min_rental_days ?? 1)

  const [rates, setRates] = useState<PersonRates>(() => personRates(settings))

  async function handleSave() {
    if (!activeBranch) return
    if (!Object.values(rates).every(validRate)) { toast.error('Enter valid size sheet rates'); return }
    if (![advancePct, depositPct].every(v => Number.isFinite(v) && v >= 0 && v <= 100) || !Number.isInteger(maxBookingWindow) || maxBookingWindow < 1 || maxBookingWindow > 730 || !Number.isInteger(minRentalDays) || minRentalDays < 1 || minRentalDays > 30) { toast.error('Enter percentages from 0 to 100, advance days from 1 to 730, and rental days from 1 to 30'); return }
    setIsSaving(true)
    try {
      const newSettings = {
        ...settings,
        min_advance_pct: advancePct,
        deposit_default_pct: depositPct,
        max_booking_window: maxBookingWindow,
        min_rental_days: minRentalDays,
        person_rates: rates,
      }
      const { error } = await supabase
        .from('branches')
        .update({ settings: newSettings })
        .eq('id', activeBranch.id).select('id').single()
      if (error) throw error

      setBranches(branches.map(b =>
        b.id === activeBranch.id ? { ...b, settings: newSettings } : b
      ))
      toast.success('Booking rules updated')
    } catch (error: any) {
      toast.error(error.message || 'Failed to save booking rules')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card className="shadow-sm border-slate-200">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">Payment Rules</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label>Suggested Advance Payment</Label>
              <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{advancePct}%</span>
              <Input aria-label="Suggested advance percentage" type="number" min={0} max={100} className="w-24" value={advancePct} onChange={e => setAdvancePct(Number(e.target.value))} />
            </div>
            <Slider
              value={[advancePct]}
              onValueChange={([v]) => setAdvancePct(v)}
              min={0} max={100} step={1}
              className="w-full"
            />
            <p className="text-xs text-slate-400">Suggested advance preset at booking time. Staff can enter any amount from zero to the booking total.</p>
          </div>

          <Separator />

          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <Label>Default Deposit Percentage</Label>
              <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-2 py-0.5 rounded">{depositPct}%</span>
              <Input aria-label="Deposit percentage" type="number" min={0} max={100} className="w-24" value={depositPct} onChange={e => setDepositPct(Number(e.target.value))} />
            </div>
            <Slider
              value={[depositPct]}
              onValueChange={([v]) => setDepositPct(v)}
              min={0} max={100} step={1}
              className="w-full"
            />
            <p className="text-xs text-slate-400">Security deposit collected at pickup, returned when items come back undamaged.</p>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-slate-200">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">Date & Scheduling Rules</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Max Advance Booking (days)</Label>
              <Slider aria-label="Advance booking days" value={[maxBookingWindow]} onValueChange={([v]) => setMaxBookingWindow(v)} min={1} max={730} step={1} />
              <Input
                type="number"
                min={1} max={730}
                value={maxBookingWindow}
                onChange={e => setMaxBookingWindow(Number(e.target.value))}
              />
              <p className="text-xs text-slate-400">How far in advance can bookings be made.</p>
            </div>

            <div className="space-y-2">
              <Label>Minimum Rental Days</Label>
              <Slider aria-label="Minimum rental days" value={[minRentalDays]} onValueChange={([v]) => setMinRentalDays(v)} min={1} max={30} step={1} />
              <Input
                type="number"
                min={1} max={30}
                value={minRentalDays}
                onChange={e => setMinRentalDays(Number(e.target.value))}
              />
              <p className="text-xs text-slate-400">Minimum rental duration per booking.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-sm border-slate-200">
        <CardHeader className="pb-4">
          <CardTitle className="text-base font-semibold">Size Sheet Rates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
            {[...PIECES.map(({ key, label }) => ({ key, label: key === 'loafer' ? 'Loafer (normal)' : label })), { key: 'loafer_premium' as const, label: 'Loafer (premium)' }].map(({ key, label }) => (
              <div key={key} className="space-y-2">
                <Label htmlFor={`rate-${key}`}>{label} (₹)</Label>
                <Input id={`rate-${key}`} type="number" min={0} max={MAX_RATE} step="0.01" value={rates[key]} onChange={e => setRates({ ...rates, [key]: Number(e.target.value) })} />
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-400">Default rate per person for new size detail rows. Staff can change them in each booking. ₹0 means free.</p>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button className="bg-blue-600 hover:bg-blue-700 text-white" onClick={handleSave} disabled={isSaving}>
          {isSaving ? 'Saving...' : <><Save className="w-4 h-4 mr-2" />Save booking rules</>}
        </Button>
      </div>
    </div>
  )
}
