import test from 'node:test'
import assert from 'node:assert/strict'
import { loadSource } from './helpers/load-source.mjs'
const sheet = loadSource('src/lib/size-sheet.ts')
const { stickerDocument } = loadSource('src/lib/size-stickers.ts')
const rates = sheet.personRates()
const person = (name, sizes = {}, extra = {}) => {
  const row = { ...sheet.newPerson(rates), name, ...extra }
  for (const [key, value] of Object.entries(sizes)) Object.assign(row.pieces[key], typeof value === 'string' ? { size: value } : value)
  return row
}

test('sizes stay independent and only chosen, paid pieces are charged', () => {
  const row = person('Arun', { suit: { size: '36', rate: 1500 }, pant: '34', shirt: 'L', loafer: '8' })
  assert.equal(row.pieces.pant.size, '34'); assert.equal(row.pieces.waistcoat.size, '')
  assert.equal(sheet.personTotal(row), 1950)
  row.pieces.shirt.included = true
  assert.equal(sheet.personTotal(row), 1750)
  row.pieces.loafer.rate = 0
  assert.equal(sheet.personTotal(row), 1500)
  assert.equal(sheet.sheetTotal([row, person('B', { shirt: 'M' })]), 1700)
})
test('settings override default rates and invalid saved values are ignored', () => {
  assert.equal(rates.shirt, 200); assert.equal(rates.loafer, 250)
  const custom = sheet.personRates({ person_rates: { suit: 1200, shirt: 0, loafer: 'bad' } })
  assert.deepEqual([custom.suit, custom.shirt, custom.loafer], [1200, 0, 250])
})
test('fill-down copies one column to later rows only', () => {
  const rows = [person('A', { suit: '34' }), person('B', { suit: '40', pant: '36' }), person('C')]
  const sized = sheet.fillDown(rows, 1, 'suit', 'size')
  assert.deepEqual(sized.map(row => row.pieces.suit.size), ['34', '40', '40'])
  assert.equal(sized[2].pieces.pant.size, '')
  rows[0].pieces.shirt = { size: '', rate: 300, included: true }
  assert.deepEqual(sheet.fillDown(rows, 0, 'shirt', 'rate').map(row => [row.pieces.shirt.rate, row.pieces.shirt.included]), [[300, true], [300, true], [300, true]])
})
test('duplicate copies sizes but not identity, and rows can be reordered', () => {
  const groom = person('Rahul', { suit: '38' }, { is_groom: true, personal_note: 'gold' })
  const copy = sheet.duplicatePerson(groom)
  assert.equal(copy.pieces.suit.size, '38'); assert.equal(copy.name, ''); assert.equal(copy.is_groom, false); assert.notEqual(copy.id, groom.id)
  copy.pieces.suit.size = '40'; assert.equal(groom.pieces.suit.size, '38')
  assert.deepEqual(sheet.movePerson([1, 2, 3], 2, 0), [3, 1, 2]); assert.deepEqual(sheet.movePerson([1, 2], 0, -1), [1, 2])
})
test('validation blocks unnamed rows only when size details is on', () => {
  assert.equal(sheet.sheetError({ enabled: false, persons: [person('')] }), null)
  assert.match(sheet.sheetError({ enabled: true, persons: [] }), /at least one/)
  assert.match(sheet.sheetError({ enabled: true, persons: [person('A'), person(' ')] }), /row 2/)
  assert.equal(sheet.sheetError({ enabled: true, persons: [person('A')] }), null)
  assert.deepEqual(sheet.toPersonRows({ enabled: false, persons: [person('A')] }), [])
})
test('database rows round trip', () => {
  const row = person('A', { kurtha: 'XL', pant: 'L' })
  const [saved] = sheet.toPersonRows({ enabled: true, persons: [row] })
  assert.equal(saved.suit_size, '')
  const [loaded] = sheet.fromPersonRows([{ ...saved, id: row.id, suit_size: null, shirt_rate: '200.00' }])
  assert.deepEqual(loaded.pieces, row.pieces)
})
test('stock check counts sizes by piece and leaves unknown categories and other branches out', () => {
  const rows = [...Array.from({ length: 10 }, (_, i) => person(`P${i}`, { suit: '36', shirt: 'M' })), person('X', { suit: '36', loafer: 'UK 8', kurtha: '2XL' }, { source_branch_id: 'other' }), person('Y', { loafer: 'UK 8', kurtha: '2XL' })]
  const result = sheet.checkStock(rows, [
    { category: 'Suits', size: '36', available: 5 }, { category: 'Suits', size: '36', available: 3 },
    { category: 'Shoes', size: '8', available: 1 }, { category: 'Kurtha', size: 'XXL', available: 1 }, { category: 'Accessories', size: 'M', available: 0 },
  ], 'main')
  assert.deepEqual(result.shortages.map(({ key, size, needed, available }) => ({ key, size, needed, available })), [{ key: 'suit', size: '36', needed: 10, available: 8 }])
  assert.deepEqual(result.unchecked, ['Shirt']); assert.equal(result.otherBranch, 1)
  assert.deepEqual(['Waistcoat', 'Waist Coats', 'T-Shirts', 'Kurta', 'Trousers', 'Cap'].map(sheet.pieceForCategory), ['waistcoat', 'waistcoat', 'shirt', 'kurtha', 'pant', null])
})
test('stickers print one escaped page per person', () => {
  const html = stickerDocument([person('<b>Arun</b>', { suit: '36' }, { is_groom: true }), person('B', { pant: '34' })], { bookingNumber: 'KOT-12', pickupDate: '2027-01-10' })
  assert.equal(html.match(/<section>/g).length, 2)
  assert.ok(!html.includes('<b>Arun')); assert.match(html, /10 Jan 2027/); assert.match(html, /KOT-12/); assert.match(html, /GROOM/)
})
