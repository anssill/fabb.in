import test from 'node:test'
import assert from 'node:assert/strict'
import { loadSource } from './helpers/load-source.mjs'

const { paymentTotals, cashExpected, netRentalIncome } = loadSource('src/lib/payment-totals.ts')
const dates = loadSource('src/lib/business-date.ts')
const { fetchAllRows } = loadSource('src/lib/fetch-all.ts')
const { cancellationReason } = loadSource('src/lib/cancellation.ts')
const id = '11111111-1111-4111-8111-111111111111'
const row = (type, amount, created_at = '2026-12-29T06:00:00Z', extra = {}) => ({ type, amount, method: 'cash', created_at, is_voided: false, ...extra })

test('refunds reduce revenue, deposits stay out of it and voided rows are ignored', () => {
  const rows = [row('advance', 1000), row('balance', '500.50'), row('penalty', 100), row('refund', 150), row('deposit', 2000), row('deposit_refund', 500), row('balance', 999, undefined, { is_voided: true })]
  assert.deepEqual(paymentTotals(rows, '2026-12-29'), { today: 1450.5, month: 1450.5, collected: 1450.5, depositsHeld: 1500 })
  assert.equal(netRentalIncome(rows.slice(0, 6)), 1450.5)
})
test('expected cash follows the drawer: deposits in, all refunds out, cash only', () => {
  const rows = [row('advance', 1000), row('deposit', 500), row('refund', 200), row('deposit_refund', 300), row('balance', 700, undefined, { method: 'upi' }), row('balance', 50, '2026-12-28T06:00:00Z')]
  assert.equal(cashExpected(rows, '2026-12-29'), 1000)
})
test('days and months follow India time around midnight', () => {
  const lateNight = row('advance', 100, '2026-12-31T19:00:00Z') // 00:30 on 1 January in India
  assert.equal(paymentTotals([lateNight], '2027-01-01').month, 100)
  assert.equal(paymentTotals([lateNight], '2026-12-31').month, 0)
  assert.equal(dates.businessDayStart('2027-01-01').toISOString(), '2026-12-31T18:30:00.000Z')
  assert.equal(dates.monthStart('2027-01-15', -1), '2026-12-01'); assert.equal(dates.monthStart('2026-12-31', 1), '2027-01-01')
  assert.equal(dates.addDays('2026-03-01', -1), '2026-02-28')
})
test('a rental is overdue only after its return day', () => {
  assert.equal(dates.isRentalOverdue('picked_up', '2026-12-29', '2026-12-29'), false)
  assert.equal(dates.isRentalOverdue('partially_returned', '2026-12-28', '2026-12-29'), true)
  for (const status of ['confirmed', 'closed', 'cancelled']) assert.equal(dates.isRentalOverdue(status, '2026-12-01', '2026-12-29'), false)
})
test('every page is loaded and a failed page is an error, not a short total', async () => {
  const source = Array.from({ length: 1201 }, (_, i) => i)
  const query = failAt => () => ({ range: async (from, to) => from === failAt ? { data: null, error: { message: 'offline' } } : { data: source.slice(from, to + 1), error: null } })
  assert.equal((await fetchAllRows(query())).length, 1201)
  await assert.rejects(fetchAllRows(query(500)), /offline/)
})
test('cancellation reasons are readable and required', () => {
  assert.equal(cancellationReason('customer_no_show'), 'Customer No Show')
  assert.equal(cancellationReason('other', ' changed date '), 'Other: changed date')
  assert.throws(() => cancellationReason(''), /Select a cancellation reason/)
})
async function cancel(body, { rpcError = null, saved = { data: [{ id }], error: null } } = {}) {
  const calls = []
  const update = { eq: () => update, select: async () => saved }
  const db = { auth: { getUser: async () => ({ data: { user: { id } } }) }, rpc: async (name, args) => { calls.push(['rpc', args.p_input.status]); return { data: { success: true }, error: rpcError } },
    from: () => ({ update: values => { calls.push(['update', values]); return update } }) }
  const { PATCH } = loadSource('src/app/api/bookings/[id]/status/route.ts', { '@/lib/supabase/server': { createClient: async () => db } })
  const response = await PATCH(new Request('https://fabb.test', { method: 'PATCH', body: JSON.stringify(body) }), { params: Promise.resolve({ id }) })
  return { status: response.status, body: await response.json(), calls }
}
test('cancelling stores the reason, and never cancels without one', async () => {
  const done = await cancel({ status: 'cancelled', cancellation_reason: 'other', notes: 'rain' })
  assert.deepEqual(done.calls, [['rpc', 'cancelled'], ['update', { cancellation_reason: 'Other: rain' }]]); assert.equal(done.status, 200)
  const missing = await cancel({ status: 'cancelled' }); assert.equal(missing.status, 400); assert.equal(missing.calls.length, 0)
  const refused = await cancel({ status: 'cancelled', cancellation_reason: 'other' }, { rpcError: { message: 'no' } }); assert.equal(refused.status, 400); assert.equal(refused.calls.length, 1)
  const lost = await cancel({ status: 'cancelled', cancellation_reason: 'other' }, { saved: { data: [], error: null } }); assert.equal(lost.status, 200); assert.match(lost.body.warning, /reason/)
  assert.deepEqual((await cancel({ status: 'closed' })).calls, [['rpc', 'closed']])
})
test('profit subtracts refunds and staff totals exclude deposits', async () => {
  const tables = {
    staff: [{ id, name: 'A', role: 'owner', business_id: id, branch_id: id }], bookings: [], expenses: [{ amount: 200, category: 'rent' }],
    booking_payments: [row('advance', 1000), row('refund', 150), row('deposit', 500), row('deposit_refund', 500)].map(entry => ({ ...entry, collected_by: id })), deposit_ledger: [],
  }
  const chain = rows => new Proxy({}, { get: (_, key) => key === 'then' ? (resolve, reject) => Promise.resolve({ data: rows, error: null }).then(resolve, reject) : key === 'single' ? async () => ({ data: rows[0], error: null }) : () => chain(rows) })
  const actions = loadSource('src/app/(dashboard)/analytics/analytics-actions.ts', { '@/lib/supabase/server': { createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id } } }) }, from: name => chain(tables[name]) }) } })
  const statement = await actions.getPLStatement('30d')
  assert.deepEqual([statement.refunds, statement.totalRevenue, statement.netProfit], [150, 850, 650])
  assert.equal((await actions.getStaffPerformance('30d'))[0].revenueHandled, 850)
  assert.equal((await actions.getRevenueStats('7d')).dailyData.length, 7)
})
