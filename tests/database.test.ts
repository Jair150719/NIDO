import { PGlite } from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
test('PostgreSQL · permisos y operaciones con cinco identidades', async (t) => {
  const db = new PGlite()
  try {
    await db.exec(`create schema auth; create role anon;create role service_role; create role authenticated;
 create table auth.users(id uuid primary key,raw_user_meta_data jsonb);
 create function auth.uid() returns uuid language sql as $$select current_setting('nido.identity')::uuid$$;
 create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text,owner_id text);
 alter table storage.objects enable row level security;
 grant usage on schema storage,auth to authenticated; grant select,insert on storage.objects to authenticated;`)
    for (const f of ['core', 'media'])
      await db.exec(
        readFileSync(
          'supabase/migrations/20261216000' + (f === 'core' ? 1 : 2) + '_' + f + '.sql',
          'utf8',
        ),
      )
    await db.exec(readFileSync('supabase/migrations/202612160003_notifications.sql', 'utf8'))
    await db.exec(readFileSync('supabase/migrations/202612160004_transfers.sql', 'utf8'))
    await db.exec(readFileSync('supabase/migrations/202612160005_closing.sql', 'utf8'))
    await db.exec(readFileSync('supabase/migrations/202612160006_forecasts.sql', 'utf8'))
    await db.exec(readFileSync('supabase/migrations/202612160007_deletion.sql', 'utf8'))
    await db.exec(readFileSync('supabase/migrations/202612160008_separate_income.sql', 'utf8'))
    const [a, b, c, d, e] = Array.from({ length: 5 }, () => randomUUID())
    for (const id of [a, b, c, d, e])
      await db.query('insert into auth.users values ($1,$2)', [id, { name: id }])
    const as = async (id: string) => {
      await db.exec('set role authenticated')
      await db.query("select set_config('nido.identity',$1,false)", [id])
    }
    async function sql(q: string, args: any[] = []) {
      return (await db.query<any>(q, args)).rows[0]?.v
    }
    const act = (op: string, p: any = {}) =>
      sql('select public.nido_action($1,$2::jsonb) v', [op, JSON.stringify(p)])
    const snap = () => sql('select public.snapshot() v')
    const row = (space: string, kind: string, body: any = { text: 'dato', date: '2026-01-01' }) => ({
      id: randomUUID(),
      space,
      kind,
      body,
      version: 0,
    })
    await as(a)
    const expired = await act('invite')
    await db.exec("reset role; update couple_invitations set expires=now()-interval '1 day'")
    await as(b)
    await assert.rejects(act('join', { code: expired }))
    await as(a)
    const code = await act('invite')
    await as(b)
    assert.equal((await snap()).pair, null)
    await act('join', { code })
    const ab = (await snap()).pair.id
    await as(c)
    await assert.rejects(act('join', { code }))
    const second = await act('invite')
    await as(d)
    await act('join', { code: second })
    const cd = (await snap()).pair.id
    await as(e)
    await act('save', row(e, 'cycle'))
    assert.equal((await snap()).items.length, 1)
    await as(a)
    const salary = row(a, 'entry', {
      amount: 300000,
      date: '2026-07-01',
      kind: 'income',
      status: 'Confirmado',
      currency: 'PEN',
    })
    const event = row(ab, 'event', { date: '2026-01-01', title: 'Aniversario', photos: [ab + '/sun'] })
    await act('save', salary)
    await act('save', salary)
    await act('save', row(a, 'cycle'))
    await db.query("insert into storage.objects(bucket_id,name) values ('private',$1)", [ab + '/sun'])
    await act('save', event)
    await act('save', { ...row(ab, 'letter'), unlock: '2099-01-01T00:00:00Z' })
    await act('save', { ...row(ab, 'letter'), unlock: '2020-01-01T00:00:00Z' })
    await t.test('Una pareja ajena no puede leer ni escribir ni descargar', async () => {
      await as(c)
      assert.equal((await snap()).items.length, 0)
      assert.equal(await sql('select count(*)::int v from records'), 0)
      assert.equal(await sql('select count(*)::int v from storage.objects'), 0)
      await assert.rejects(act('save', row(ab, 'message')))
      await assert.rejects(act('remove', { ...event, version: 1 }))
      await assert.rejects(db.exec('delete from records'))
      await as(a)
      await assert.rejects(act('save', row(cd, 'message')))
    })
    await t.test('Sueldo, diario y cartas futuras ocultos a la pareja', async () => {
      await as(b)
      assert.deepEqual((await snap()).items.map((i: any) => i.kind).sort(), ['event', 'letter'])
      assert.equal(await sql('select count(*)::int v from records'), 2)
      assert.equal(await sql('select count(*)::int v from storage.objects'), 1)
      await assert.rejects(act('save', row(a, 'cycle')))
      await assert.rejects(act('save', { ...event, version: 1 }))
    })
    await t.test('Aceptación separada, versiones, idempotencia y cierre', async () => {
      await as(a)
      await act('propose', { currency: 'PEN', mode: 'Mixta', amount: 60000, date: '2020-01-01' })
      const id = (await snap()).agreement.id
      await assert.rejects(act('accept', { id }))
      const expense = row(id, 'entry', {
        amount: 35000,
        date: '2026-07-02',
        currency: 'PEN',
        kind: 'expense',
        status: 'Confirmado',
      })
      await assert.rejects(act('save', expense))
      await as(b)
      await act('accept', { id })
      assert.equal(
        (await snap()).items.some((i: any) => i.id === salary.id),
        false,
      )
      assert.equal(await sql('select count(*)::int v from records where space=$1', [a]), 0)
      assert.equal(await sql('select count(*)::int v from financial_change_log where space=$1', [a]), 0)
      await assert.rejects(act('save', { ...salary, version: 1 }))
      await act('save', expense)
      await act('save', expense)
      await assert.rejects(act('save', { ...expense, body: { ...expense.body, amount: 100 } }))
      const deposit = row(id, 'entry', { ...expense.body, kind: 'deposit' })
      const earned = row(id, 'entry', { ...expense.body, kind: 'income' })
      await act('save', earned)
      assert.equal((await snap()).items.filter((i: any) => i.body.kind === 'withdraw').length, 0)
      await assert.rejects(act('save', deposit))
      await act('transfer', deposit)
      await act('transfer', deposit)
      assert.equal((await snap()).items.filter((i: any) => i.body.kind === 'withdraw').length, 1)
      await as(a)
      assert.equal((await snap()).items.filter((i: any) => i.body.kind === 'withdraw').length, 0)
      await as(b)
      const correction = { id: deposit.id, version: 1 }
      await as(a)
      await assert.rejects(act('reclassify', correction))
      await as(c)
      await assert.rejects(act('reclassify', correction))
      await as(b)
      await act('reclassify', correction)
      await assert.rejects(act('reclassify', correction))
      assert.equal(
        (await snap()).items.find((i: any) => i.body.kind === 'withdraw').body.status,
        'Anulado',
      )
      assert.equal((await snap()).items.find((i: any) => i.id === deposit.id).body.kind, 'income')
      await as(a)
      assert.equal(
        (await snap()).items.some((i: any) => i.body.kind === 'withdraw'),
        false,
      )
      await as(b)
      const tx = row(id, 'settlement', { ...expense.body, kind: 'settle', confirmed: false, paid: 0 })
      await act('save', tx)
      await assert.rejects(act('confirm_settlement', { id: tx.id }))
      await as(a)
      await act('confirm_settlement', { id: tx.id })
      await act('close', { id })
      assert.equal(await sql('select count(*)::int v from closing_statements'), 1)
      await as(b)
      assert.equal(await sql('select count(*)::int v from closing_statements'), 1)
      await as(e)
      assert.equal(await sql('select count(*)::int v from closing_statements'), 0)
      await as(a)
      await assert.rejects(act('save', { ...expense, id: randomUUID() }))
      assert.equal((await snap()).items.filter((i: any) => i.kind === 'entry').length, 1)
    })
    await t.test('Avisos agrupados, silencio y cola privada', async () => {
      await as(b)
      await act('save', row(b, 'device', { text: 'token-ficticio' }))
      await as(a)
      await act('save', row(ab, 'message'))
      await act('save', row(ab, 'message'))
      await assert.rejects(sql('select * from take_notices()'))
      await db.exec('reset role')
      assert.equal(await sql('select count(*)::int v from take_notices()'), 1)
      await as(b)
      await act('save', row(b, 'settings', { quiet: true }))
      await as(a)
      await act('save', row(ab, 'message'))
      await db.exec('reset role')
      assert.equal(await sql('select count(*)::int v from take_notices()'), 0)
    })
    await t.test('Desvinculación y reintento desde un dispositivo desconectado', async () => {
      await as(b)
      await act('leave')
      await as(a)
      assert.equal((await snap()).items.length, 2)
      await assert.rejects(act('save', row(ab, 'message')))
      assert.equal(await sql('select count(*)::int v from storage.objects'), 0)
      const next = await act('invite')
      await as(e)
      await act('join', { code: next })
      assert.notEqual((await snap()).pair.id, ab)
      assert.equal((await snap()).items.length, 1)
    })
    await t.test('Previsiones mensuales sin duplicar y cobro confirmado', async () => {
      const series = row(e, 'entry', {
        ...salary.body,
        date: '2028-01-31',
        repeat: 'Mensual',
        occurrences: 3,
      })
      await act('save', series)
      await act('save', series)
      const later = (await snap()).items.filter((i: any) => i.body.series === series.id)
      assert.deepEqual(later.map((i: any) => i.body.date).sort(), ['2028-02-29', '2028-03-31'])
      assert.equal(later[0].body.status, 'Pendiente')
      await act('save', { ...later[0], body: { ...later[0].body, status: 'Confirmado' } })
      assert.equal((await snap()).items.filter((i: any) => i.kind === 'entry').length, 3)
    })
    await t.test('Eliminación solo tras cerrar la pareja', async () => {
      await db.exec('reset role')
      await assert.rejects(db.query('delete from auth.users where id=$1', [a]))
      await as(e)
      await act('leave')
      await db.exec('reset role')
      await db.query('delete from auth.users where id=$1', [e])
      assert.equal(await sql('select count(*)::int v from records where owner=$1', [e]), 0)
    })
  } finally {
    await db.close()
  }
})
