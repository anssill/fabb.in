import { money } from './booking-pricing'

export const PIECES = [
  { key: 'suit', label: 'Suit / Coat', sizes: ['34', '36', '38', '40', '42', '44', '46', '48', '50'] },
  { key: 'waistcoat', label: 'Waistcoat', sizes: ['34', '36', '38', '40', '42', '44', '46', '48', '50'] },
  { key: 'pant', label: 'Pant', sizes: ['28', '30', '32', '34', '36', '38', '40', '42', '44', 'S', 'M', 'L', 'XL', 'XXL'] },
  { key: 'shirt', label: 'Shirt', sizes: ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'] },
  { key: 'kurtha', label: 'Kurtha', sizes: ['S', 'M', 'L', 'XL', 'XXL', 'XXXL'] },
  { key: 'loafer', label: 'Loafer', sizes: ['6', '7', '8', '9', '10', '11'] },
] as const
export type PieceKey = typeof PIECES[number]['key']
export interface Piece { size: string; rate: number; included: boolean }
export interface Person {
  id: string
  name: string
  is_groom: boolean
  note: string
  personal_note: string
  source_branch_id: string | null
  pieces: Record<PieceKey, Piece>
}
export interface SizeSheet { enabled: boolean; persons: Person[] }
export const MAX_PERSONS = 200
export const MAX_RATE = 9999999
export const EMPTY_SHEET: SizeSheet = { enabled: false, persons: [] }

export type PersonRates = Record<PieceKey | 'loafer_premium', number>
export const DEFAULT_PERSON_RATES: PersonRates = { suit: 0, waistcoat: 0, pant: 0, shirt: 200, kurtha: 0, loafer: 250, loafer_premium: 600 }
export const validRate = (value: number) => Number.isFinite(value) && value >= 0 && value <= MAX_RATE
export function personRates(settings?: Record<string, unknown> | null): PersonRates {
  const saved = (settings?.person_rates ?? {}) as Record<string, unknown>
  return Object.fromEntries(Object.entries(DEFAULT_PERSON_RATES).map(([key, fallback]) => {
    const value = saved[key] == null ? fallback : Number(saved[key])
    return [key, validRate(value) ? value : fallback]
  })) as PersonRates
}

const mapPieces = (build: (key: PieceKey) => Piece) =>
  Object.fromEntries(PIECES.map(({ key }) => [key, build(key)])) as Record<PieceKey, Piece>

export function newPerson(rates: PersonRates): Person {
  return { id: crypto.randomUUID(), name: '', is_groom: false, note: '', personal_note: '', source_branch_id: null, pieces: mapPieces(key => ({ size: '', rate: rates[key], included: false })) }
}
/** Copies sizes and rates; the name and groom details belong to one person only. */
export function duplicatePerson(person: Person): Person {
  return { ...person, id: crypto.randomUUID(), name: '', is_groom: false, personal_note: '', pieces: mapPieces(key => ({ ...person.pieces[key] })) }
}
/** A piece without a size is not being taken, so it costs nothing. */
export const pieceAmount = (piece: Piece) => piece.size.trim() && !piece.included ? money(piece.rate) : 0
export const personTotal = (person: Person) => money(PIECES.reduce((sum, { key }) => sum + pieceAmount(person.pieces[key]), 0))
export const sheetTotal = (persons: Person[]) => money(persons.reduce((sum, person) => sum + personTotal(person), 0))
export const personSizes = (person: Person) => PIECES.filter(({ key }) => person.pieces[key].size.trim()).map(({ key, label }) => ({ key, label, size: person.pieces[key].size.trim() }))
export const isBlankPerson = (person: Person) => !person.name.trim() && !person.note.trim() && !person.personal_note.trim() && !personSizes(person).length

/** Copies one row's size and/or rate for a piece to every row below it. */
export function fillDown(persons: Person[], from: number, key: PieceKey, what: 'size' | 'rate'): Person[] {
  const source = persons[from].pieces[key]
  const patch = what === 'size' ? { size: source.size } : { rate: source.rate, included: source.included }
  return persons.map((person, index) => index <= from ? person : { ...person, pieces: { ...person.pieces, [key]: { ...person.pieces[key], ...patch } } })
}
export function movePerson(persons: Person[], from: number, to: number): Person[] {
  if (to < 0 || to >= persons.length) return persons
  const next = [...persons]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

export function sheetError(sheet: SizeSheet): string | null {
  if (!sheet.enabled) return null
  if (!sheet.persons.length) return 'Add at least one person, or switch Size Details to No.'
  if (sheet.persons.length > MAX_PERSONS) return `Maximum ${MAX_PERSONS} people per booking.`
  const unnamed = sheet.persons.flatMap((person, index) => person.name.trim() ? [] : [index + 1])
  if (unnamed.length) return `Enter a name for row ${unnamed.slice(0, 5).join(', ')}${unnamed.length > 5 ? ` and ${unnamed.length - 5} more` : ''}.`
  const badRate = sheet.persons.findIndex(person => PIECES.some(({ key }) => !validRate(person.pieces[key].rate)))
  return badRate >= 0 ? `Check the rates for ${sheet.persons[badRate].name}.` : null
}

/** Database column form. */
export function toPersonRows(sheet: SizeSheet) {
  if (!sheet.enabled) return []
  return sheet.persons.map(person => ({
    name: person.name.trim(), is_groom: person.is_groom, note: person.note, personal_note: person.is_groom ? person.personal_note : '',
    source_branch_id: person.source_branch_id,
    ...Object.fromEntries(PIECES.flatMap(({ key }) => {
      const { size, rate, included } = person.pieces[key]
      return [[`${key}_size`, size.trim()], [`${key}_rate`, money(rate)], [`${key}_included`, included]]
    })),
  }))
}
export function fromPersonRows(rows: Record<string, unknown>[]): Person[] {
  return rows.map(row => ({
    id: String(row.id), name: String(row.name ?? ''), is_groom: row.is_groom === true, note: String(row.note ?? ''),
    personal_note: String(row.personal_note ?? ''), source_branch_id: (row.source_branch_id as string | null) ?? null,
    pieces: mapPieces(key => ({ size: String(row[`${key}_size`] ?? ''), rate: Number(row[`${key}_rate`] ?? 0), included: row[`${key}_included`] === true })),
  }))
}

/** Which size-sheet column an inventory category supplies. */
export function pieceForCategory(category: string): PieceKey | null {
  if (/waist\s*-?coat|vest/i.test(category)) return 'waistcoat'
  if (/suit|coat|blazer|tuxedo/i.test(category)) return 'suit'
  if (/pant|trouser/i.test(category)) return 'pant'
  if (/shirt/i.test(category)) return 'shirt'
  if (/kurth?a/i.test(category)) return 'kurtha'
  if (/loafer|shoe|footwear/i.test(category)) return 'loafer'
  return null
}
export function normalizeSize(size: string) {
  const value = size.toUpperCase().replace(/\s+/g, '').replace(/^UK/, '')
  return value.replace(/^(\d)XL$/, (_, count) => 'X'.repeat(Number(count)) + 'L')
}
export interface StockLine { category: string; size: string; available: number }
export interface StockCheck { shortages: { key: PieceKey; label: string; size: string; needed: number; available: number }[]; unchecked: string[]; otherBranch: number }

export function checkStock(persons: Person[], stock: StockLine[], bookingBranchId?: string | null): StockCheck {
  const available = new Map<PieceKey, Map<string, number>>()
  for (const line of stock) {
    const key = pieceForCategory(line.category)
    if (!key) continue
    const sizes = available.get(key) ?? new Map<string, number>()
    const size = normalizeSize(line.size)
    sizes.set(size, (sizes.get(size) ?? 0) + line.available)
    available.set(key, sizes)
  }
  // Pieces sent from another branch do not use this branch's stock.
  const local = persons.filter(person => !person.source_branch_id || person.source_branch_id === bookingBranchId)
  const result: StockCheck = { shortages: [], unchecked: [], otherBranch: persons.length - local.length }
  for (const { key, label } of PIECES) {
    const needed = new Map<string, { size: string; count: number }>()
    for (const person of local) {
      const size = person.pieces[key].size.trim()
      if (!size) continue
      const entry = needed.get(normalizeSize(size)) ?? { size, count: 0 }
      entry.count += 1
      needed.set(normalizeSize(size), entry)
    }
    if (!needed.size) continue
    const sizes = available.get(key)
    if (!sizes) { result.unchecked.push(label); continue }
    for (const [size, entry] of needed) {
      const count = sizes.get(size) ?? 0
      if (entry.count > count) result.shortages.push({ key, label, size: entry.size, needed: entry.count, available: count })
    }
  }
  return result
}
