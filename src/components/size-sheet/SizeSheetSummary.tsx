'use client'

import { AlertTriangle } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { personSizes, personTotal, sheetTotal, pieceAmount, type Person } from '@/lib/size-sheet'
import { money } from '@/lib/booking-pricing'
import { useSizeStock, type SizeStockScope } from './useSizeStock'

export const rupees = (value: number) => `₹${value.toLocaleString('en-IN')}`

/** Warnings only: neither the sheet total nor the booking total is ever changed here. */
export function SizeSheetChecks({ persons, itemsTotal, stock }: { persons: Person[]; itemsTotal: number; stock?: SizeStockScope }) {
  const total = sheetTotal(persons)
  const difference = money(total - itemsTotal)
  const { result, failed, loading } = useSizeStock(persons, stock ?? { pickupDate: '', returnDate: '' }, !!stock && persons.length > 0)
  return <div className="space-y-2" aria-live="polite">
    <div className="space-y-1 rounded-xl bg-muted p-4 text-sm">
      <div className="flex justify-between font-semibold"><span>Size sheet total ({persons.length} {persons.length === 1 ? 'person' : 'people'})</span><span>{rupees(total)}</span></div>
      <div className="flex justify-between text-muted-foreground"><span>Booking items total (before GST)</span><span>{rupees(itemsTotal)}</span></div>
    </div>
    {persons.length > 0 && difference !== 0 && <p role="alert" className="flex gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><span>Size sheet is {rupees(Math.abs(difference))} {difference > 0 ? 'more' : 'less'} than the booking items total. Check the rates or the item prices. Nothing is changed automatically.</span></p>}
    {!!result?.shortages.length && <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
      <p className="flex gap-2 font-medium"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />Stock is short for these dates. You can still save.</p>
      <ul className="mt-1 list-disc space-y-0.5 pl-10">{result.shortages.map(line => <li key={line.key + line.size}>{line.label} {line.size} needed for {line.needed} {line.needed === 1 ? 'person' : 'people'}, only {line.available} available</li>)}</ul>
    </div>}
    {!!result?.unchecked.length && <p className="text-xs text-muted-foreground">Stock not checked for {result.unchecked.join(', ')}: no matching inventory category in this branch.</p>}
    {!!result?.otherBranch && <p className="text-xs text-muted-foreground">{result.otherBranch} {result.otherBranch === 1 ? 'person is' : 'people are'} supplied by another branch and not counted against this branch&apos;s stock.</p>}
    {loading && <p role="status" className="text-xs text-muted-foreground">Checking stock…</p>}
    {failed && <p className="text-xs text-muted-foreground">Stock could not be checked. You can still save.</p>}
  </div>
}

export function SizeSheetTable({ persons, branchNames, onEdit }: { persons: Person[]; branchNames: Record<string, string>; onEdit?: (id: string) => void }) {
  return <ol className="divide-y rounded-xl border">{persons.map((person, index) => <li key={person.id} className="flex items-start gap-3 p-3 text-sm">
    <span className="w-6 shrink-0 text-right text-muted-foreground">{index + 1}.</span>
    <div className="min-w-0 flex-1 space-y-1">
      <p className="flex flex-wrap items-center gap-2 break-words font-medium">{person.name || <span className="text-destructive">No name</span>}{person.is_groom && <Badge>Groom</Badge>}{person.source_branch_id && <Badge variant="outline">From {branchNames[person.source_branch_id] ?? 'other branch'}</Badge>}</p>
      <p className="text-muted-foreground">{personSizes(person).map(({ key, label, size }) => {
        const piece = person.pieces[key]
        return <span key={key} className="mr-3 inline-block">{label} <strong className="text-foreground">{size}</strong> {pieceAmount(piece) ? rupees(piece.rate) : 'Free'}</span>
      })}{!personSizes(person).length && 'No sizes yet'}</p>
      {person.note && <p className="whitespace-pre-wrap break-words">Note: {person.note}</p>}
      {person.is_groom && person.personal_note && <p className="whitespace-pre-wrap break-words">Groom: {person.personal_note}</p>}
    </div>
    <div className="shrink-0 text-right"><p className="font-semibold">{rupees(personTotal(person))}</p>{onEdit && <Button type="button" variant="ghost" size="sm" onClick={() => onEdit(person.id)}>Edit</Button>}</div>
  </li>)}</ol>
}
