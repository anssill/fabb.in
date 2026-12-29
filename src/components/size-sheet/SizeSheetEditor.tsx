'use client'

import { useState, type Dispatch, type SetStateAction } from 'react'
import { ArrowDown, ArrowUp, ChevronDown, ChevronUp, Copy, Crown, Plus, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import {
  MAX_PERSONS, MAX_RATE, PIECES, duplicatePerson, fillDown, isBlankPerson, movePerson, newPerson, personSizes, personTotal, pieceAmount,
  type Person, type PersonRates, type Piece, type PieceKey, type SizeSheet,
} from '@/lib/size-sheet'
import { SizeSheetChecks, rupees } from './SizeSheetSummary'
import type { SizeStockScope } from './useSizeStock'

const SELECT = 'h-11 w-full rounded-lg border border-input bg-background px-3 text-base sm:text-sm'

interface Props {
  sheet: SizeSheet
  setSheet: Dispatch<SetStateAction<SizeSheet>>
  rates: PersonRates
  itemsTotal: number
  stock: SizeStockScope
  branches: { id: string; name: string }[]
  openId: string | null
  setOpenId: (id: string | null) => void
}

export function SizeSheetEditor({ sheet, setSheet, rates, itemsTotal, stock, branches, openId, setOpenId }: Props) {
  const [bulk, setBulk] = useState('')
  const { persons } = sheet
  const setPersons = (update: (persons: Person[]) => Person[]) => setSheet(current => ({ ...current, persons: update(current.persons) }))
  const patch = (id: string, change: Partial<Person>) => setPersons(list => list.map(person => person.id === id ? { ...person, ...change } : person))
  const patchPiece = (id: string, key: PieceKey, change: Partial<Piece>) =>
    setPersons(list => list.map(person => person.id === id ? { ...person, pieces: { ...person.pieces, [key]: { ...person.pieces[key], ...change } } } : person))
  const undoable = (message: string, update: (persons: Person[]) => Person[]) => {
    const before = persons
    setPersons(update)
    toast.success(message, { action: { label: 'Undo', onClick: () => setPersons(() => before) } })
  }
  const add = (count: number) => {
    const allowed = Math.min(count, MAX_PERSONS - persons.length)
    if (allowed < 1) { toast.error(`Maximum ${MAX_PERSONS} people per booking.`); return }
    const added = Array.from({ length: allowed }, () => newPerson(rates))
    setPersons(list => [...list, ...added])
    setOpenId(added[0].id)
    if (allowed < count) toast.info(`Added ${allowed}. Maximum is ${MAX_PERSONS} people.`)
  }
  const bulkCount = Number(bulk)
  const bulkValid = Number.isInteger(bulkCount) && bulkCount > 0
  const blankRows = persons.filter(isBlankPerson).length

  return <section className="space-y-4" aria-label="Size details">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="flex items-center gap-2 font-semibold"><Users className="h-4 w-4 text-primary" />Size Details</h3><p className="text-xs text-muted-foreground">Person-wise sizes for group bookings (optional)</p></div>
      <div role="group" aria-label="Add size details" className="flex rounded-full border p-1">{[false, true].map(value => <button key={String(value)} type="button" aria-pressed={sheet.enabled === value} onClick={() => setSheet(current => ({ ...current, enabled: value }))} className={`h-9 min-w-16 rounded-full px-4 text-sm font-medium ${sheet.enabled === value ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>{value ? 'Yes' : 'No'}</button>)}</div>
    </div>

    {sheet.enabled && <>
      <form className="flex flex-wrap items-end gap-2 rounded-xl border p-3" onSubmit={event => { event.preventDefault(); event.stopPropagation(); if (bulkValid) { add(bulkCount); setBulk('') } }}>
        <div className="min-w-32 flex-1 space-y-1"><Label htmlFor="bulk-people">How many people?</Label><Input id="bulk-people" className="h-11" type="number" inputMode="numeric" min="1" max={MAX_PERSONS} value={bulk} onChange={event => setBulk(event.target.value)} placeholder="e.g. 35" /></div>
        <Button type="submit" className="h-11" disabled={!bulkValid}>Add rows</Button>
        <Button type="button" variant="outline" className="h-11" onClick={() => add(1)}><Plus className="mr-1 h-4 w-4" />One person</Button>
      </form>
      {blankRows > 0 && persons.length > 1 && <Button type="button" variant="ghost" size="sm" onClick={() => undoable(`${blankRows} empty rows removed`, list => list.filter(person => !isBlankPerson(person)))}>Remove {blankRows} empty {blankRows === 1 ? 'row' : 'rows'}</Button>}

      <ol className="space-y-2">{persons.map((person, index) => <PersonRow key={person.id} person={person} index={index} count={persons.length} open={openId === person.id} branches={branches} bookingBranchId={stock.branchId} rates={rates}
        onToggle={() => setOpenId(openId === person.id ? null : person.id)}
        onChange={change => patch(person.id, change)}
        onPiece={(key, change) => patchPiece(person.id, key, change)}
        onNext={() => { const next = persons[index + 1]; if (next) setOpenId(next.id); else add(1) }}
        onMove={offset => setPersons(list => movePerson(list, index, index + offset))}
        onDuplicate={() => {
          if (persons.length >= MAX_PERSONS) { toast.error(`Maximum ${MAX_PERSONS} people per booking.`); return }
          const copy = duplicatePerson(person)
          setPersons(list => [...list.slice(0, index + 1), copy, ...list.slice(index + 1)])
          setOpenId(copy.id)
        }}
        onDelete={() => undoable(`${person.name || `Row ${index + 1}`} removed`, list => list.filter(entry => entry.id !== person.id))}
        onFill={(key, what) => undoable(`${PIECES.find(piece => piece.key === key)!.label} ${what} copied to ${persons.length - index - 1} rows below`, list => fillDown(list, index, key, what))}
      />)}</ol>
      <SizeSheetChecks persons={persons} itemsTotal={itemsTotal} stock={stock} />
    </>}
  </section>
}

interface RowProps {
  person: Person; index: number; count: number; open: boolean; rates: PersonRates
  branches: Props['branches']; bookingBranchId?: string | null
  onToggle: () => void; onNext: () => void; onDuplicate: () => void; onDelete: () => void
  onChange: (change: Partial<Person>) => void
  onPiece: (key: PieceKey, change: Partial<Piece>) => void
  onMove: (offset: number) => void
  onFill: (key: PieceKey, what: 'size' | 'rate') => void
}

function PersonRow({ person, index, count, open, rates, branches, bookingBranchId, onToggle, onNext, onDuplicate, onDelete, onChange, onPiece, onMove, onFill }: RowProps) {
  const label = person.name || `person ${index + 1}`
  const sizes = personSizes(person)
  const last = index === count - 1
  const otherBranches = branches.filter(branch => branch.id !== bookingBranchId)
  const unknownBranch = person.source_branch_id && !branches.some(branch => branch.id === person.source_branch_id)
  return <li className={`rounded-xl border bg-background ${open ? 'border-primary' : ''}`}>
    <div className="flex items-center gap-2 p-2 sm:p-3">
      <span className="w-6 shrink-0 text-center text-sm text-muted-foreground">{index + 1}</span>
      <Input aria-label={`Name of person ${index + 1}`} className="h-11 min-w-0 flex-1 text-base sm:text-sm" maxLength={120} placeholder="Name" value={person.name} onChange={event => onChange({ name: event.target.value })} />
      {person.is_groom && <Crown aria-label="Groom" className="h-4 w-4 shrink-0 text-amber-500" />}
      <span className="shrink-0 text-sm font-semibold">{rupees(personTotal(person))}</span>
      <Button type="button" variant="outline" size="icon" className="h-11 w-11 shrink-0" aria-expanded={open} aria-label={`${open ? 'Close' : 'Open'} sizes for ${label}`} onClick={onToggle}>{open ? <ChevronUp className="h-5 w-5" /> : <ChevronDown className="h-5 w-5" />}</Button>
    </div>
    {!open && <button type="button" onClick={onToggle} className="block w-full px-3 pb-3 pl-11 text-left text-xs text-muted-foreground">{sizes.length ? sizes.map(({ label, size }) => `${label.split(' ')[0]} ${size}`).join(' · ') : 'Tap to add sizes'}</button>}
    {open && <div className="space-y-4 border-t p-3">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">{PIECES.map(({ key, label, sizes }) => <PieceField key={key} id={`${person.id}-${key}`} label={label} sizes={sizes} piece={person.pieces[key]} onChange={change => onPiece(key, change)}
        loaferRates={key === 'loafer' ? { normal: rates.loafer, premium: rates.loafer_premium } : undefined} />)}</div>
      {!last && <div className="space-y-1"><Label htmlFor={`${person.id}-fill`}>Copy to all rows below</Label>
        <select id={`${person.id}-fill`} className={SELECT} value="" onChange={event => { const [key, what] = event.target.value.split(':'); if (key) onFill(key as PieceKey, what as 'size' | 'rate') }}>
          <option value="">Choose a size or rate…</option>
          <optgroup label="Size">{PIECES.filter(({ key }) => person.pieces[key].size).map(({ key, label }) => <option key={key} value={`${key}:size`}>{label} size {person.pieces[key].size}</option>)}</optgroup>
          <optgroup label="Rate">{PIECES.map(({ key, label }) => <option key={key} value={`${key}:rate`}>{label} rate {person.pieces[key].included ? 'Free' : rupees(person.pieces[key].rate)}</option>)}</optgroup>
        </select></div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1"><Label htmlFor={`${person.id}-note`}>Note</Label><Input id={`${person.id}-note`} className="h-11" maxLength={500} value={person.note} onChange={event => onChange({ note: event.target.value })} placeholder="Alteration, colour…" /></div>
        {(otherBranches.length > 0 || unknownBranch) && <div className="space-y-1"><Label htmlFor={`${person.id}-branch`}>Item comes from</Label><select id={`${person.id}-branch`} className={SELECT} value={person.source_branch_id ?? ''} onChange={event => onChange({ source_branch_id: event.target.value || null })}>
          <option value="">This branch</option>{otherBranches.map(branch => <option key={branch.id} value={branch.id}>{branch.name}</option>)}{unknownBranch && <option value={person.source_branch_id!}>Other branch</option>}
        </select></div>}
      </div>
      <Button type="button" variant={person.is_groom ? 'default' : 'outline'} className="h-11" aria-pressed={person.is_groom} onClick={() => onChange({ is_groom: !person.is_groom })}><Crown className="mr-2 h-4 w-4" />{person.is_groom ? 'Groom' : 'Mark as groom'}</Button>
      {person.is_groom && <div className="space-y-1"><Label htmlFor={`${person.id}-groom`}>Groom personal note</Label><Textarea id={`${person.id}-groom`} maxLength={1000} value={person.personal_note} onChange={event => onChange({ personal_note: event.target.value })} /></div>}
      <div className="flex flex-wrap gap-2 border-t pt-3">
        <Button type="button" variant="outline" size="icon" className="h-11 w-11" disabled={index === 0} aria-label={`Move ${label} up`} onClick={() => onMove(-1)}><ArrowUp className="h-4 w-4" /></Button>
        <Button type="button" variant="outline" size="icon" className="h-11 w-11" disabled={last} aria-label={`Move ${label} down`} onClick={() => onMove(1)}><ArrowDown className="h-4 w-4" /></Button>
        <Button type="button" variant="outline" className="h-11" onClick={onDuplicate}><Copy className="mr-2 h-4 w-4" />Duplicate</Button>
        <Button type="button" variant="ghost" className="h-11 text-destructive" onClick={onDelete}><Trash2 className="mr-2 h-4 w-4" />Delete</Button>
        <Button type="button" className="ml-auto h-11" onClick={onNext}>{last ? 'Add next person' : 'Next person'}</Button>
      </div>
    </div>}
  </li>
}

function PieceField({ id, label, sizes, piece, loaferRates, onChange }: { id: string; label: string; sizes: readonly string[]; piece: Piece; loaferRates?: { normal: number; premium: number }; onChange: (change: Partial<Piece>) => void }) {
  const [custom, setCustom] = useState(false)
  const typing = custom || (!!piece.size && !sizes.includes(piece.size))
  const free = !!piece.size && pieceAmount(piece) === 0
  return <div className="space-y-2 rounded-lg bg-muted/40 p-2">
    <Label htmlFor={id}>{label}</Label>
    <select id={id} className={SELECT} value={typing ? 'custom' : piece.size} onChange={event => {
      const value = event.target.value
      setCustom(value === 'custom')
      onChange({ size: value === 'custom' ? '' : value })
    }}><option value="">None</option>{sizes.map(size => <option key={size}>{size}</option>)}<option value="custom">Type custom…</option></select>
    {typing && <Input autoFocus={custom} aria-label={`Custom ${label} size`} className="h-11" maxLength={20} value={piece.size} onChange={event => { setCustom(true); onChange({ size: event.target.value }) }} placeholder="Type size" />}
    {piece.size && <>
      <div className="flex items-center gap-1">
        <Input aria-label={`${label} rate`} className="h-11 min-w-0 flex-1 px-2" type="number" inputMode="decimal" min="0" max={MAX_RATE} step="0.01" disabled={piece.included} placeholder="0" value={piece.included ? 0 : piece.rate || ''} onChange={event => onChange({ rate: Math.min(MAX_RATE, Math.max(0, Number(event.target.value) || 0)) })} />
        <Button type="button" variant={piece.included ? 'default' : 'outline'} className="h-11 px-2" aria-pressed={piece.included} aria-label={`${label} included free`} onClick={() => onChange({ included: !piece.included })}>Free</Button>
      </div>
      {loaferRates && !piece.included && <div className="flex flex-wrap gap-1">{([['Normal', loaferRates.normal], ['Premium', loaferRates.premium]] as const).map(([name, rate]) => <Button key={name} type="button" size="sm" className="h-9 flex-auto px-1 text-xs" variant={piece.rate === rate ? 'secondary' : 'ghost'} aria-pressed={piece.rate === rate} onClick={() => onChange({ rate })}>{name} {rupees(rate)}</Button>)}</div>}
      {free && !piece.included && <p className="text-xs text-muted-foreground">₹0 = free</p>}
    </>}
  </div>
}
