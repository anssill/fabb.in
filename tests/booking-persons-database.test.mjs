import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createTestDatabase } from './helpers/database.mjs'

test('person-wise sizes save with bookings and follow branch rules', async t => {
  const db = await createTestDatabase(); t.after(() => db.close())
  const [owner, viewer, elsewhere, biz, foreignBiz, branch, other, foreignBranch, customer, item, variant] = Array.from({ length: 11 }, () => randomUUID())
  for (const id of [owner, viewer, elsewhere]) await db.query('insert into auth.users(id,email) values($1,$2)', [id, `${id}@test.invalid`])
  await db.query("insert into businesses(id,name,slug,owner_id) values($1,'Sizes','sizes',$2),($3,'Foreign','foreign',null)", [biz, owner, foreignBiz])
  await db.query("insert into branches(id,business_id,name,prefix) values($1,$2,'Main','MAIN'),($3,$2,'Other','OTH'),($4,$5,'Foreign','FOR')", [branch, biz, other, foreignBranch, foreignBiz])
  await db.query(`insert into staff(id,business_id,branch_id,email,role,permissions) values($1,$2,$3,'o@test.invalid','owner','{}'),($4,$2,$3,'v@test.invalid','staff','{}'),($5,$2,$6,'e@test.invalid','staff','{"manage_bookings":true}')`, [owner, biz, branch, viewer, elsewhere, other])
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [owner])
  await db.query("insert into customers(id,business_id,branch_id,name,phone) values($1,$2,$3,'Customer','9999999999')", [customer, biz, branch])
  await db.query("insert into items(id,business_id,branch_id,name,category,price) values($1,$2,$3,'Suit','Suits',1000)", [item, biz, branch])
  await db.query("insert into item_variants(id,item_id,business_id,branch_id,size,total_stock) values($1,$2,$3,$4,'36',50)", [variant, item, biz, branch])
  const create = async (persons, requestId = randomUUID()) => (await db.query('select create_priced_booking($1::jsonb) result', [JSON.stringify({
    businessId: biz, branchId: branch, requestId, customer: { id: customer }, dates: { pickup_date: '2027-01-10', return_date: '2027-01-12' },
    payment: { advance_amount: 0 }, items: [{ item_id: item, variant_id: variant, quantity: 2, price: 1000 }], persons,
  })])).rows[0].result.booking_id
  const rows = async id => (await db.query('select * from booking_persons where booking_id=$1 order by sort_order', [id])).rows
  const booking = async id => (await db.query('select *,updated_at::text version from bookings where id=$1', [id])).rows[0]
  const save = (id, persons, version) => db.query('select save_booking_persons($1,$2::jsonb,$3)', [id, JSON.stringify(persons), version])
  const actAs = id => db.query("select set_config('request.jwt.claim.sub',$1,true)", [id])
  const isolated = (name, fn) => t.test(name, async () => { await db.exec('begin; set local role authenticated'); try { await fn() } finally { await db.exec('rollback') } })
  const rejects = async (run, pattern) => { await db.exec('savepoint failure'); await assert.rejects(run(), pattern); await db.exec('rollback to savepoint failure') }

  await isolated('bookings without size details are unchanged', async () => {
    const id = await create(undefined)
    assert.equal((await rows(id)).length, 0); assert.equal(Number((await booking(id)).total_amount), 2000)
  })
  await isolated('40 people save in order, optional sizes stay blank and the total is untouched', async () => {
    const people = Array.from({ length: 40 }, (_, i) => ({ name: ` Person ${i} `, suit_size: '36', pant_size: '34', waistcoat_size: '', kurtha_size: ' ', shirt_rate: 200, shirt_included: true, is_groom: i === 0, personal_note: 'gold', source_branch_id: i === 1 ? other : null }))
    const request = randomUUID(), id = await create(people, request), saved = await rows(id)
    assert.deepEqual(saved.map(row => row.name), people.map(row => row.name.trim()))
    assert.deepEqual([saved[0].suit_size, saved[0].pant_size, saved[0].waistcoat_size, saved[0].kurtha_size], ['36', '34', null, null])
    assert.equal(saved[0].personal_note, 'gold'); assert.equal(saved[1].personal_note, null); assert.equal(saved[1].source_branch_id, other)
    assert.equal(Number((await booking(id)).total_amount), 2000)
    assert.equal(await create([], request), id); assert.equal((await rows(id)).length, 40)
  })
  await isolated('an invalid person rolls back the whole booking', async () => {
    await rejects(() => create([{ name: ' ' }]), /needs a name/)
    await rejects(() => create([{ name: 'A', suit_rate: -1 }]), /check/)
    await rejects(() => create([{ name: 'A', suit_rate: 'NaN' }]), /check|overflow/)
    await rejects(() => create([{ name: 'A', source_branch_id: foreignBranch }]), /foreign key/)
    assert.equal((await db.query('select count(*)::int n from bookings')).rows[0].n, 0)
  })
  await isolated('editing replaces rows, keeps prices and rejects stale or closed bookings', async () => {
    const id = await create([{ name: 'A' }]); const version = (await booking(id)).version
    await save(id, [{ name: 'B', shirt_size: 'XL' }, { name: 'C' }], version)
    assert.deepEqual((await rows(id)).map(row => row.name), ['B', 'C']); assert.equal(Number((await booking(id)).total_amount), 2000)
    await rejects(() => save(id, [], version), /booking changed/)
    await save(id, [], (await booking(id)).version); assert.equal((await rows(id)).length, 0)
    await db.query("update bookings set status='cancelled' where id=$1", [id])
    await rejects(async () => save(id, [{ name: 'A' }], (await booking(id)).version), /closed or cancelled/)
  })
  await isolated('branch and permission rules match bookings', async () => {
    const id = await create([{ name: 'A' }]); const { version } = await booking(id)
    await actAs(viewer); assert.equal((await rows(id)).length, 1)
    await rejects(() => save(id, [], version), /permission/)
    assert.equal((await db.query('delete from booking_persons where booking_id=$1 returning id', [id])).rows.length, 0)
    await actAs(elsewhere); assert.equal((await rows(id)).length, 0)
    await rejects(() => save(id, [], version), /permission/)
    await rejects(() => db.query("insert into booking_persons(booking_id,business_id,branch_id,sort_order,name) values($1,$2,$3,0,'X')", [id, biz, other]), /row-level security/)
  })
})
