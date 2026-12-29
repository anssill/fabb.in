'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ruler } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { SizeSheetEditor } from '@/components/size-sheet/SizeSheetEditor'
import { SizeSheetChecks, SizeSheetTable } from '@/components/size-sheet/SizeSheetSummary'
import { personRates, sheetError, type Person, type SizeSheet } from '@/lib/size-sheet'
import { useAppStore } from '@/lib/store'
import { saveSizeDetails } from '../size-actions'

interface Props {
  bookingId: string
  businessId: string
  branchId: string
  updatedAt: string
  pickupDate: string
  returnDate: string
  itemsTotal: number
  persons: Person[]
  reserved: Record<string, number>
}
const draftKey = (bookingId: string) => `fabb_size_draft:${bookingId}`
function readDraft(bookingId: string): SizeSheet | null {
  try {
    const draft = JSON.parse(localStorage.getItem(draftKey(bookingId)) ?? 'null') as SizeSheet | null
    return draft && Array.isArray(draft.persons) ? draft : null
  } catch { return null }
}
function writeDraft(bookingId: string, sheet: SizeSheet | null) {
  try {
    if (sheet) localStorage.setItem(draftKey(bookingId), JSON.stringify(sheet))
    else localStorage.removeItem(draftKey(bookingId))
  } catch { /* Private browsing or full storage: editing still works without a draft. */ }
}

export function EditSizeDetailsDialog(props: Props) {
  const router = useRouter()
  const branches = useAppStore(state => state.branches)
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [reviewing, setReviewing] = useState(false)
  const [sheet, setSheet] = useState<SizeSheet>({ enabled: false, persons: [] })
  const [opened, setOpened] = useState<{ sheet: SizeSheet; updatedAt: string } | null>(null)
  const [draft, setDraft] = useState<SizeSheet | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const rates = personRates(branches.find(branch => branch.id === props.branchId)?.settings)
  const branchNames = useMemo(() => Object.fromEntries(branches.map(branch => [branch.id, branch.name])), [branches])
  const stock = { businessId: props.businessId, branchId: props.branchId, pickupDate: props.pickupDate, returnDate: props.returnDate, reserved: props.reserved }
  const changed = !!opened && sheet !== opened.sheet
  const error = sheetError(sheet)

  // Keep unsaved rows on this device in case the page closes midway.
  useEffect(() => {
    if (!open || !changed) return
    const timer = setTimeout(() => writeDraft(props.bookingId, sheet), 500)
    return () => clearTimeout(timer)
  }, [open, changed, sheet, props.bookingId])

  const onOpenChange = (value: boolean) => {
    if (saving) return
    if (value) {
      // The version is fixed when editing starts, so another person's later save is never overwritten.
      const initial = { enabled: true, persons: props.persons }
      setSheet(initial)
      setOpened({ sheet: initial, updatedAt: props.updatedAt })
      setDraft(readDraft(props.bookingId))
      setReviewing(false)
      setOpenId(null)
    } else if (changed) writeDraft(props.bookingId, sheet)
    setOpen(value)
  }
  const save = async () => {
    if (error || saving || !opened) return
    setSaving(true)
    try {
      const result = await saveSizeDetails(props.bookingId, sheet, opened.updatedAt)
      if (result.error) throw new Error(result.error)
      writeDraft(props.bookingId, null)
      toast.success(sheet.enabled ? 'Size details saved' : 'Size details removed')
      setOpen(false)
      router.refresh()
    } catch (failure) {
      toast.error(failure instanceof Error ? failure.message : 'Could not save size details')
    } finally { setSaving(false) }
  }

  return <Dialog open={open} onOpenChange={onOpenChange}>
    <DialogTrigger asChild><Button variant="outline"><Ruler className="mr-2 h-4 w-4" />{props.persons.length ? `Size details (${props.persons.length})` : 'Add size details'}</Button></DialogTrigger>
    <DialogContent className="flex h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-3xl">
      <DialogHeader className="px-4 pb-3 pt-6 sm:px-6"><DialogTitle>{reviewing ? 'Review size details' : 'Size details'}</DialogTitle><DialogDescription>{reviewing ? 'Check every person before saving.' : 'Products and prices of this booking are not changed here.'}</DialogDescription></DialogHeader>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain px-4 pb-4 sm:px-6">
        {draft && !reviewing && <div role="status" className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          <span className="flex-1">Unsaved changes from last time on this device ({draft.persons.length} people).</span>
          <Button type="button" size="sm" onClick={() => { setSheet(draft); setDraft(null) }}>Restore</Button>
          <Button type="button" size="sm" variant="outline" onClick={() => { writeDraft(props.bookingId, null); setDraft(null) }}>Discard</Button>
        </div>}
        {!reviewing
          ? <SizeSheetEditor sheet={sheet} setSheet={setSheet} rates={rates} itemsTotal={props.itemsTotal} stock={stock} branches={branches} openId={openId} setOpenId={setOpenId} />
          : sheet.enabled
            ? <><SizeSheetChecks persons={sheet.persons} itemsTotal={props.itemsTotal} stock={stock} /><SizeSheetTable persons={sheet.persons} branchNames={branchNames} onEdit={id => { setOpenId(id); setReviewing(false) }} /></>
            : <p role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">Saving will remove size details for {props.persons.length} people from this booking.</p>}
      </div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t bg-background px-4 py-3 sm:px-6">
        {error && <p className="mr-auto text-sm text-destructive">{error}</p>}
        <Button type="button" variant="outline" disabled={saving} onClick={() => reviewing ? setReviewing(false) : onOpenChange(false)}>{reviewing ? 'Back to edit' : 'Cancel'}</Button>
        {reviewing ? <Button type="button" disabled={!!error || saving} onClick={save}>{saving ? 'Saving…' : 'Save size details'}</Button>
          : <Button type="button" disabled={!!error || (!sheet.enabled && !props.persons.length)} onClick={() => setReviewing(true)}>Review</Button>}
      </div>
    </DialogContent>
  </Dialog>
}
