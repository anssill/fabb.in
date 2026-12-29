import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadSource } from './helpers/load-source.mjs'

const { inBookingView } = loadSource('src/lib/booking-views.ts')

const today = '2026-12-30'
const row = (status, pickup_date, return_date) => ({ status, pickup_date, return_date })
const views = booking => ['active', 'overdue', 'pickups', 'returns', 'upcoming', 'out', 'returned', 'closed', 'cancelled', 'all'].filter(view => inBookingView(booking, view, today))

test('a confirmed booking for today is a pickup, not something already out', () => {
  assert.deepEqual(views(row('confirmed', today, '2027-01-02')), ['active', 'pickups', 'upcoming', 'all'])
})
test('an item due back today is a return and is not late yet', () => {
  assert.deepEqual(views(row('picked_up', '2026-12-28', today)), ['active', 'returns', 'out', 'all'])
})
test('an item due yesterday is late, also when part of it came back', () => {
  assert.deepEqual(views(row('partially_returned', '2026-12-25', '2026-12-29')), ['active', 'overdue', 'out', 'all'])
})
test('finished bookings leave the active list', () => {
  assert.deepEqual(views(row('closed', today, today)), ['closed', 'all'])
  assert.deepEqual(views(row('cancelled', today, today)), ['cancelled', 'all'])
})
test('a booking without dates never counts as due', () => {
  assert.deepEqual(views(row('draft', null, null)), ['active', 'upcoming', 'all'])
})
