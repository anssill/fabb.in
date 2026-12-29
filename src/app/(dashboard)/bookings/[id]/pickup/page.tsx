'use client'

import { SplitPaymentFields } from '@/components/payments/SplitPaymentFields'
import { paymentParts, paymentError, paymentSummary, type PaymentPart, type PaymentMethod } from '@/lib/payment-splits'

import { useRef, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { Badge } from '@/components/ui/badge'

import { Textarea } from '@/components/ui/textarea'
import {
  User, Package, IndianRupee, CheckCircle2, ChevronLeft,
  Loader2, ArrowRight, ShieldCheck, AlertTriangle, Camera, Edit2, X, QrCode
} from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'
import { safeJsonParse, isValidUuid } from '@/lib/api-utils'
import { MediaUpload } from '@/components/shared/MediaUpload'



type BookingItem = {
  id: string
  item_name: string
  size: string
  quantity: number
  price: number
  item: { tracking_mode: string } | null
  booking_item_assets: Array<{ asset_id: string; released_at: string | null; asset: { asset_code: string; status: string } | null }>
}

type Booking = {
  id: string
  booking_number: string
  status: string
  total_amount: number
  advance_amount: number
  balance_due: number
  deposit_amount: number
  pickup_date: string
  return_date: string
  business_id: string
  branch_id: string
  customer: { id: string; name: string; phone: string } | null
  booking_items: BookingItem[]
  booking_payments: Array<{ type: string; amount: number; is_voided: boolean }>
  rental_balance: number
  deposit_balance: number
}

export default function PickupPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string

  const [booking, setBooking] = useState<Booking | null>(null)
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState(1)
  const [submitting, setSubmitting] = useState(false)

  // Step 1
  const [customerVerified, setCustomerVerified] = useState(false)

  // Step 2 — balance payment
  const [balanceSplits, setBalanceSplits] = useState<PaymentPart[]>()
  const [balanceMethod, setBalanceMethod] = useState<PaymentMethod>('cash')
  const [balanceAmount, setBalanceAmount] = useState('')
  const [balanceRef, setBalanceRef] = useState('')
  const [balanceNotes, setBalanceNotes] = useState('')
  const [skipBalance, setSkipBalance] = useState(false)

  // Step 3 — deposit
  const [depositSplits, setDepositSplits] = useState<PaymentPart[]>()
  const [depositMethod, setDepositMethod] = useState<PaymentMethod>('cash')
  const [depositAmount, setDepositAmount] = useState('')
  const [depositRef, setDepositRef] = useState('')
  const [depositNotes, setDepositNotes] = useState('')
  const [skipDeposit, setSkipDeposit] = useState(false)
  const [depositAlreadyCollected, setDepositAlreadyCollected] = useState(false)

  useEffect(() => {
    async function load() {
      if (!isValidUuid(id)) {
        setLoading(false)
        return
      }
      const supabase = createClient()
      const { data } = await supabase
        .from('bookings')
        .select(`
          id, booking_number, status, total_amount, advance_amount,
          balance_due, deposit_amount, pickup_date, return_date,
          business_id, branch_id, pickup_photos,
          customer:customers(id, name, phone),
          booking_items(id, item_name, size, quantity, price, item:items(tracking_mode), booking_item_assets(asset_id, released_at, asset:inventory_assets(asset_code, status))),
          booking_payments(type, amount, is_voided)
        `)
        .eq('id', id)
        .single()

      if (data) {
        const bk = data as any
        const customer = Array.isArray(bk.customer) ? bk.customer[0] : bk.customer
        const payments = (bk.booking_payments || []).filter((p: any) => !p.is_voided)
        
        const rentalPaid = payments
          .filter((p: any) => ['advance', 'balance'].includes(p.type))
          .reduce((sum: number, payment: any) => sum + Number(payment.amount), 0)
          - payments.filter((p: any) => p.type === 'refund').reduce((sum: number, payment: any) => sum + Number(payment.amount), 0)
        
        // Calculate deposit payments only (deposit - deposit_refund)
        const depositPaid = payments
          .filter((p: any) => ['deposit', 'deposit_refund'].includes(p.type))
          .reduce((s: number, p: any) => s + (p.type === 'deposit_refund' ? -Number(p.amount) : Number(p.amount)), 0)

        const rentalBalance = Math.max(0, Number(bk.total_amount) - rentalPaid)
        const depositBalance = Math.max(0, Number(bk.deposit_amount ?? 0) - depositPaid)

        setBooking({ 
          ...bk, 
          customer, 
          rental_balance: rentalBalance, 
          deposit_balance: depositBalance 
        })
        setPickupPhotos(Array.isArray(bk.pickup_photos) ? bk.pickup_photos : [])
        setBalanceAmount(String(rentalBalance))
        setDepositAmount(String(depositBalance))
        const collected = depositBalance <= 0
        setDepositAlreadyCollected(collected)
        if (collected) setSkipDeposit(true)
      }
      setLoading(false)
    }
    load()
  }, [id])

  const balanceDue = booking ? booking.rental_balance : 0
  const depositNeeded = booking ? booking.deposit_balance : 0
  const totalSteps = 5

  const [pickupPhotos, setPickupPhotos] = useState<string[]>([])
  const [isEditingDeposit, setIsEditingDeposit] = useState(false)
  const [newDepositTotal, setNewDepositTotal] = useState('')

  const pickupRequest = useRef<{ payload: string; key: string } | null>(null)
  const handleConfirmPickup = async () => {
    if (!booking) return
    setSubmitting(true)
    try {
      const payments = []
      if (balanceDue > 0 && !skipBalance && Number(balanceAmount) > 0) payments.push(...paymentParts(Number(balanceAmount), { method: balanceMethod, reference: balanceRef, splits: balanceSplits }).map(part => ({ ...part, type: 'balance', notes: balanceNotes.trim() || null })))
      if (depositNeeded > 0 && !skipDeposit && !depositAlreadyCollected && Number(depositAmount) > 0) payments.push(...paymentParts(Number(depositAmount), { method: depositMethod, reference: depositRef, splits: depositSplits }).map(part => ({ ...part, type: 'deposit', notes: depositNotes.trim() || null })))
      const payload = JSON.stringify({ payments, pickupPhotos })
      if (pickupRequest.current?.payload !== payload) pickupRequest.current = { payload, key: crypto.randomUUID() }
      const res = await fetch(`/api/bookings/${booking.id}/status`, {
        method: 'PATCH', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'picked_up', idempotencyKey: pickupRequest.current.key, payments, pickupPhotos }),
      })
      if (!res.ok) { const result = await safeJsonParse(res); throw new Error(result.error || 'Failed to confirm pickup') }
      toast.success('Pickup confirmed! Booking is now active.')
      router.push(`/bookings/${booking.id}`)
    } catch (err: any) {
      toast.error(err.message || 'Failed to confirm pickup')
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
      </div>
    )
  }

  if (!booking) {
    return (
      <div className="text-center py-16">
        <p className="text-slate-500">Booking not found.</p>
        <Button asChild variant="outline" className="mt-4">
          <Link href="/bookings">Back to Bookings</Link>
        </Button>
      </div>
    )
  }

  if (!['confirmed', 'hold'].includes(booking.status)) {
    return (
      <div className="space-y-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/bookings/${id}`}><ChevronLeft className="w-4 h-4 mr-1" />Back to Booking</Link>
        </Button>
        <Card>
          <CardContent className="py-12 text-center">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 text-amber-400" />
            <p className="text-lg font-medium text-slate-900">Pickup not available</p>
            <p className="text-sm text-slate-500 mt-1">
              This booking is currently <span className="font-semibold capitalize">{booking.status}</span>. Only confirmed rentals can be picked up.
            </p>
          </CardContent>
        </Card>
      </div>
    )
  }

  const customer = booking.customer

  return (
    <div className="space-y-6 max-w-2xl glass:mx-auto glass:space-y-4">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`/bookings/${id}`}><ChevronLeft className="w-4 h-4 mr-1" />Back</Link>
        </Button>
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Process Pickup</h1>
          <p className="text-sm text-slate-500 font-mono">{booking.booking_number}</p>
        </div>
      </div>

      {/* Step indicator */}
      <div className="flex items-center gap-0 bg-white border border-slate-200 rounded-lg p-4 glass:rounded-[1.65rem]">
        {Array.from({ length: totalSteps }).map((_, idx) => {
          const stepNum = idx + 1
          const isDone = step > stepNum
          const isCurrent = step === stepNum
          const labels = ['Verify', 'Balance', 'Deposit', 'Documentation', 'Confirm']
          return (
            <div key={stepNum} className="flex items-center flex-1">
              <div className={`flex items-center gap-1.5 ${isCurrent || isDone ? 'text-blue-600' : 'text-slate-400'}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0
                  ${isDone ? 'bg-blue-600 text-white' :
                    isCurrent ? 'bg-blue-100 text-blue-700 ring-2 ring-blue-300' :
                    'bg-slate-100 text-slate-400'}`}>
                  {isDone ? <CheckCircle2 className="w-4 h-4" /> : stepNum}
                </div>
                <span className="text-xs font-medium hidden sm:block">{labels[idx]}</span>
              </div>
              {idx < totalSteps - 1 && (
                <div className={`flex-1 h-0.5 mx-2 ${isDone ? 'bg-blue-400' : 'bg-slate-200'}`} />
              )}
            </div>
          )
        })}
      </div>

      {/* Step 1 — Verify Customer */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              Step 1 — Verify Customer
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-slate-50 rounded-lg p-5 text-center">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-3">
                <User className="w-7 h-7 text-blue-600" />
              </div>
              <p className="text-2xl font-bold text-slate-900">{customer?.name || '—'}</p>
              <p className="text-lg text-slate-600 mt-1">{customer?.phone || ''}</p>
            </div>

            <div className="space-y-3">
              <p className="text-sm text-slate-600">Items in this booking:</p>
              {booking.booking_items.map((bi) => (
                <div key={bi.id} className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0">
                  <div className="flex items-center gap-2">
                    <Package className="w-4 h-4 text-slate-400" />
                    <div><span className="text-sm font-medium">{bi.item_name}</span>{(bi.booking_item_assets ?? []).filter((entry) => !entry.released_at).length ? <p className="text-xs font-mono text-blue-600">{(bi.booking_item_assets ?? []).filter((entry) => !entry.released_at).map((entry) => { const asset = Array.isArray(entry.asset) ? entry.asset[0] : entry.asset; return asset?.asset_code }).filter(Boolean).join(', ')}</p> : null}</div>
                  </div>
                  <span className="text-xs text-slate-500">Size {bi.size} × {bi.quantity}</span>
                </div>
              ))}
            </div>

            {booking.booking_items.some((bi) => { const item = Array.isArray(bi.item) ? bi.item[0] : bi.item; return item?.tracking_mode === 'asset' && (bi.booking_item_assets ?? []).filter((entry) => !entry.released_at).length < bi.quantity }) ? <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><QrCode className="mt-0.5 h-4 w-4 shrink-0" /><p>Premium pieces still need asset tags. Go back to the booking, use <strong>Scan Item Tag</strong> for every piece, then return here to complete pickup.</p></div> : null}

            <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <Checkbox
                id="customer-verify"
                checked={customerVerified}
                onCheckedChange={(v) => setCustomerVerified(Boolean(v))}
                className="mt-0.5"
              />
              <Label htmlFor="customer-verify" className="text-sm cursor-pointer leading-relaxed">
                I have verified the customer is present and has confirmed their identity. The items listed above are correct.
              </Label>
            </div>

            <Button
              className="w-full bg-blue-600 hover:bg-blue-700"
              disabled={!customerVerified}
              onClick={() => setStep(2)}
            >
              Continue <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Step 2 — Balance Payment */}
      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <IndianRupee className="w-5 h-5 text-blue-600" />
              Step 2 — Collect Balance Payment
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {balanceDue <= 0 ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-5 text-center">
                <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-2" />
                <p className="text-base font-semibold text-green-800">No balance due</p>
                <p className="text-sm text-green-600 mt-1">Rental amount has been fully paid.</p>
              </div>
            ) : (
              <>
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex justify-between items-center">
                  <span className="text-sm font-medium text-amber-800">Balance Due</span>
                  <span className="text-xl font-bold text-amber-900">₹{balanceDue.toLocaleString('en-IN')}</span>
                </div>

                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
                  <Checkbox
                    id="skip-balance"
                    checked={skipBalance}
                    onCheckedChange={(v) => setSkipBalance(Boolean(v))}
                  />
                  <Label htmlFor="skip-balance" className="text-sm cursor-pointer">
                    Skip balance collection (collect later)
                  </Label>
                </div>

                {!skipBalance && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label>Amount (₹)</Label>
                      <Input
                        type="number"
                        value={balanceAmount}
                        onChange={(e) => setBalanceAmount(e.target.value)}
                        placeholder={String(balanceDue)}
                      />
                    </div>
                    <SplitPaymentFields total={Number(balanceAmount)} value={{ method: balanceMethod, reference: balanceRef, splits: balanceSplits }} onChange={value => { setBalanceMethod(value.method); setBalanceRef(value.reference ?? ''); setBalanceSplits(value.splits) }}/>
                    <div className="space-y-1.5">
                      <Label>Notes (optional)</Label>
                      <Textarea value={balanceNotes} onChange={(e) => setBalanceNotes(e.target.value)} rows={2} placeholder="Any notes..." />
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700" onClick={() => { const error = !skipBalance ? paymentError(Number(balanceAmount), { method: balanceMethod, splits: balanceSplits }) : null; if (error) { toast.error(error); return } setStep(3) }}>
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3 — Deposit */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center justify-between">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                Step 3 — Collect Deposit
              </div>
              <Button 
                variant="ghost" 
                size="sm" 
                className="text-xs text-blue-600 h-8"
                onClick={() => setIsEditingDeposit(!isEditingDeposit)}
              >
                {isEditingDeposit ? 'Cancel' : <><Edit2 className="w-3 h-3 mr-1" /> Edit Amount</>}
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {isEditingDeposit ? (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 space-y-3">
                <Label className="text-blue-800">New Deposit Amount (₹)</Label>
                <div className="flex gap-2">
                  <Input 
                    type="number" 
                    value={newDepositTotal} 
                    onChange={(e) => setNewDepositTotal(e.target.value)}
                    placeholder="Enter deposit to collect now"
                  />
                  <Button onClick={() => {
                    const val = parseFloat(newDepositTotal)
                    if (Number.isFinite(val) && val >= 0) {
                      setBooking(b => b ? { ...b, deposit_balance: val } : b)
                      // The entered amount still has to be collected, so do not treat it as already paid.
                      setDepositAlreadyCollected(val === 0)
                      setSkipDeposit(val === 0)
                      setDepositSplits(undefined)
                      setDepositAmount(String(val))
                      setIsEditingDeposit(false)
                      toast.success(val > 0 ? 'Choose how the deposit is paid, then continue.' : 'No deposit will be collected.')
                    }
                  }}>Apply</Button>
                </div>
                <p className="text-xs text-blue-600">The deposit is recorded when you confirm the pickup.</p>
              </div>
            ) : (
              depositNeeded <= 0 ? (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 text-center">
                  <p className="text-base font-semibold text-slate-700">No deposit required</p>
                  <p className="text-sm text-slate-500 mt-1">Nothing is due now. Use the edit button above to collect a deposit.</p>
                </div>
              ) : depositAlreadyCollected ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-5 text-center">
                  <CheckCircle2 className="w-10 h-10 text-green-600 mx-auto mb-2" />
                  <p className="text-base font-semibold text-green-800">Deposit already collected</p>
                  <p className="text-sm text-green-600 mt-1">₹{depositNeeded.toLocaleString('en-IN')} was collected at booking time.</p>
                </div>
              ) : (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex justify-between items-center">
                  <span className="text-sm font-medium text-blue-800">Deposit Amount</span>
                  <span className="text-xl font-bold text-blue-900">₹{depositNeeded.toLocaleString('en-IN')}</span>
                </div>
              )
            )}

            {!depositAlreadyCollected && depositNeeded > 0 && !isEditingDeposit && (
              <>
                <div className="flex items-center gap-2 p-3 bg-slate-50 rounded-lg">
                  <Checkbox
                    id="skip-deposit"
                    checked={skipDeposit}
                    onCheckedChange={(v) => setSkipDeposit(Boolean(v))}
                  />
                  <Label htmlFor="skip-deposit" className="text-sm cursor-pointer">
                    Skip deposit collection (collect later)
                  </Label>
                </div>

                {!skipDeposit && (
                  <div className="space-y-3">
                    <div className="space-y-1.5">
                      <Label>Amount (₹)</Label>
                      <Input
                        type="number"
                        value={depositAmount}
                        onChange={(e) => setDepositAmount(e.target.value)}
                        placeholder={String(depositNeeded)}
                      />
                    </div>
                    <SplitPaymentFields total={Number(depositAmount)} value={{ method: depositMethod, reference: depositRef, splits: depositSplits }} onChange={value => { setDepositMethod(value.method); setDepositRef(value.reference ?? ''); setDepositSplits(value.splits) }}/>
                    <div className="space-y-1.5">
                      <Label>Notes (optional)</Label>
                      <Textarea value={depositNotes} onChange={(e) => setDepositNotes(e.target.value)} rows={2} placeholder="Any notes..." />
                    </div>
                  </div>
                )}
              </>
            )}

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>Back</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700" onClick={() => { if (isEditingDeposit) { toast.error('Apply the deposit amount first'); return } const error = !skipDeposit ? paymentError(Number(depositAmount), { method: depositMethod, splits: depositSplits }) : null; if (error) { toast.error(error); return } setStep(4) }}>
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 4 — Documentation */}
      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Camera className="w-5 h-5 text-blue-600" />
              Step 4 — Documentation (Photos)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-500">Take photos of the customer with the items or any specific condition notes.</p>
            
            <MediaUpload
              bucket="rental-evidence"
              path={`${booking.business_id}/bookings/${id}/pickup`}
              value={pickupPhotos}
              onUploadComplete={(url) => setPickupPhotos(prev => [...prev, url])}
              onRemove={(url) => setPickupPhotos(prev => prev.filter(p => p !== url))}
              multiple={true}
            />

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => { const error = !skipBalance ? paymentError(Number(balanceAmount), { method: balanceMethod, splits: balanceSplits }) : null; if (error) { toast.error(error); return } setStep(3) }}>Back</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700" onClick={() => setStep(5)}>
                Continue <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 5 — Confirm */}
      {step === 5 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-blue-600" />
              Step 5 — Confirm Pickup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Customer</p>
                <p className="text-base font-semibold">{customer?.name} · {customer?.phone}</p>
              </div>

              <div className="bg-slate-50 rounded-lg p-4 space-y-2">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Items ({booking.booking_items.length})</p>
                {booking.booking_items.map((bi) => (
                  <div key={bi.id} className="flex justify-between text-sm">
                    <span>{bi.item_name} <span className="text-slate-400">({bi.size})</span></span>
                    <span className="text-slate-600">×{bi.quantity}</span>
                  </div>
                ))}
              </div>

              {(balanceDue > 0 && !skipBalance) && (
                <div className="bg-amber-50 rounded-lg p-4 flex justify-between text-sm">
                  <span className="font-medium text-amber-800">Balance to collect</span>
                  <span className="font-bold text-amber-900">{paymentSummary(Number(balanceAmount), { method: balanceMethod, splits: balanceSplits })}</span>
                </div>
              )}

              {(depositNeeded > 0 && !skipDeposit && !depositAlreadyCollected) && (
                <div className="bg-blue-50 rounded-lg p-4 flex justify-between text-sm">
                  <span className="font-medium text-blue-800">Deposit to collect</span>
                  <span className="font-bold text-blue-900">{paymentSummary(Number(depositAmount), { method: depositMethod, splits: depositSplits })}</span>
                </div>
              )}

              {pickupPhotos.length > 0 && (
                <div className="bg-violet-50 rounded-lg p-4 space-y-2">
                  <p className="text-xs font-semibold text-violet-500 uppercase tracking-wide">Documentation</p>
                  <p className="text-sm font-medium text-violet-800">{pickupPhotos.length} photos captured</p>
                </div>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <Button variant="outline" className="flex-1" onClick={() => { const error = !skipDeposit ? paymentError(Number(depositAmount), { method: depositMethod, splits: depositSplits }) : null; if (error) { toast.error(error); return } setStep(4) }} disabled={submitting}>Back</Button>
              <Button
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
                onClick={handleConfirmPickup}
                disabled={submitting}
              >
                {submitting ? (
                  <><Loader2 className="w-4 h-4 mr-2 animate-spin" />Processing...</>
                ) : (
                  <><CheckCircle2 className="w-4 h-4 mr-2" />Confirm Pickup</>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
