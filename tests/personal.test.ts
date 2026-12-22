import { PGlite } from '@electric-sql/pglite'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'

test('Instalación personal · dos cuentas, mensajes diferidos, aislamiento y conservación', async () => {
  const sql = readFileSync('Nido-para-dos.sql', 'utf8')
  let cursor = 0
  for (const name of readdirSync('supabase/migrations')
    .filter((s) => s.endsWith('.sql'))
    .sort()) {
    const part = readFileSync('supabase/migrations/' + name, 'utf8')
    const index = sql.indexOf(part, cursor)
    assert.ok(index >= cursor, 'Falta ' + name + '. Vuelve a ejecutar node install/personal.mjs')
    cursor = index + part.length
  }
  const db = new PGlite()
  try {
    await db.exec(`create schema auth; create role anon;create role service_role; create role authenticated;
      create table auth.users(id uuid primary key, raw_user_meta_data jsonb);
      create function auth.uid() returns uuid language sql as $$select current_setting('nido.identity')::uuid$$;
      create schema storage;create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
      create table storage.objects(bucket_id text,name text,owner_id text);
      alter table storage.objects enable row level security;
      grant usage on schema storage,auth to authenticated; grant select,insert on storage.objects to authenticated;`)
    const add = (id: string) => db.query('insert into auth.users(id) values ($1)', [id])
    const [a, b, c] = [randomUUID(), randomUUID(), randomUUID()]
    await add(a)
    await assert.rejects(db.exec(sql), /dos cuentas/)
    await db.exec('rollback')
    await add(b)
    await db.exec(sql)
    await assert.rejects(add(c), /nido_solo_dos/)
    assert.equal((await db.query('select * from auth.users')).rows.length, 2)
    await db.exec('set role anon')
    await assert.rejects(db.exec('select public.snapshot()'))
    async function login(id: string) {
      await db.exec('set role authenticated')
      await db.query("select set_config('nido.identity',$1,false)", [id])
    }
    const snap = async () =>
      (await db.query<{ data: any }>('select public.snapshot() data')).rows[0].data
    const act = async (kind: string, payload: object = {}) =>
      (
        await db.query<{ data: string }>('select public.nido_action($1,$2::jsonb) data', [
          kind,
          JSON.stringify(payload),
        ])
      ).rows[0].data
    await login(a)
    const code = await act('invite')
    await login(b)
    assert.equal((await snap()).pair, null)
    await act('join', { code })
    const space = (await snap()).pair.id
    await login(a)
    await act('save', {
      id: randomUUID(),
      kind: 'message',
      version: 0,
      space,
      body: { text: 'Nos vemos el jueves' },
    })
    await act('save', {
      id: randomUUID(),
      kind: 'cycle',
      version: 0,
      space: a,
      body: { date: '2026-12-16' },
    })
    await act('save', {
      id: randomUUID(),
      kind: 'entry',
      version: 0,
      space: a,
      body: {
        kind: 'income',
        amount: 12345,
        date: '2026-12-16',
        status: 'Confirmado',
        currency: 'PEN',
      },
    })
    await db.exec('reset role')
    await assert.rejects(db.exec(sql), /proyecto nuevo/)
    await db.exec('rollback')
    await login(b)
    assert.deepEqual(
      (await snap()).items.map((r: any) => r.body),
      [{ text: 'Nos vemos el jueves' }],
    )
    await act('propose', { currency: 'PEN', mode: 'Mixta', amount: 0, date: '2026-01-01' })
    const agreement = (await snap()).agreement.id
    const expense = {
      id: randomUUID(),
      kind: 'entry',
      space: agreement,
      owner: a,
      version: 0,
      body: {
        amount: 1001,
        currency: 'PEN',
        date: '2025-12-01',
        source: randomUUID(),
        kind: 'expense',
        status: 'Confirmado',
        category: 'Cita',
        paid: 1001,
        share: 501,
        rule: 'Partes iguales',
      },
    }
    const share = (item: object) =>
      db.query('select public.nido_share_expense($1::jsonb)', [JSON.stringify(item)])
    await assert.rejects(share(expense))
    await login(a)
    await assert.rejects(share(expense))
    await act('accept', { id: agreement })
    await assert.rejects(share({ ...expense, body: { ...expense.body, account: 'Mi cuenta personal' } }))
    await share(expense)
    await assert.rejects(share({ ...expense, id: randomUUID() }))
    await login(b)
    assert.equal((await snap()).items.find((i: any) => i.kind === 'entry').body.amount, 1001)
    await act('leave')
    await login(a)
    assert.equal((await snap()).pair, null)
    assert.deepEqual((await snap()).items.map((r: any) => r.kind).sort(), ['cycle', 'entry'])
  } finally {
    await db.close()
  }
})
