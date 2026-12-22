import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID as uid } from 'node:crypto'
import { consume, produce, connect, disconnect, type Link } from '../src/exchange'
import { parseCode, makeCode } from '../src/nearby'
import type { DemoDB } from '../src/demo'
import type { Agreement, Item, Member, Pair } from '../src/domain'
const a: Member = { id: uid(), name: 'A' },
  b: Member = { id: uid(), name: 'B' },
  third: Member = { id: uid(), name: 'C' }
function fixture() {
  const db: DemoDB = { agreements: [], people: [a], pairs: [], invites: [], items: [] }
  const pair: Pair = { id: uid(), members: [{ ...a }, { ...b }], start: '2026-01-01', title: 'Casa' }
  const link: Link = {
    peer: b.id,
    pair: pair.id,
    secret: 'private',
    ip: '',
    host: true,
    editor: a.id,
    revision: 0,
    ended: [],
  }
  connect(db, a.id, pair, link)
  const remote = { ...link, peer: a.id, host: false }
  const frame = produce(db, remote, b.id)
  const proposal: Agreement = {
    id: uid(),
    creator: b.id,
    couple: pair.id,
    status: 'pending',
    body: { mode: 'Mixta', currency: 'PEN', date: '2026-01-01' },
  }
  return { db, link, pair, frame, proposal }
}
function row(owner: string, space: string, kind: Item['kind']): Item {
  return { id: uid(), owner, space, kind, version: 1, body: { text: 'confidencial' } }
}
test('Invitaciones Wi-Fi · 128 bits aleatorios, separadores y entrada inválida', () => {
  for (const ip of ['10.0.0.1', '192.168.43.9', '172.19.254.254']) {
    const raw = makeCode(ip)
    const { key, ip: actual } = parseCode(raw.toLowerCase().replaceAll('-', ' '))
    assert.equal(actual, ip)
    assert.equal(atob(key).length, 16)
    assert.notEqual(key, parseCode(makeCode(ip)).key)
    assert.throws(() => parseCode(raw.slice(0, -1)))
  }
  assert.throws(() => parseCode('0f0e0e0d0f0e0e0d'))
})
test('Proyección Wi-Fi · solo registros explícitos, sin ciclo, sueldo, cartas futuras ni otros perfiles', () => {
  const { db, link, pair, proposal } = fixture()
  db.agreements = [proposal]
  const message = row(a.id, pair.id, 'message')
  db.items = [
    message,
    row(a.id, a.id, 'entry'),
    row(a.id, a.id, 'cycle'),
    row(third.id, pair.id, 'message'),
    row(a.id, proposal.id, 'entry'),
    row(a.id, pair.id, 'cycle'),
    { ...row(a.id, pair.id, 'letter'), unlock: '2099-01-01T10:03:00Z' },
  ]
  const v = produce(db, link, a.id)
  assert.deepEqual(v.rows, [message])
  assert.ok(!JSON.stringify(v).includes('private'))
  assert.throws(() => produce(db, link, third.id))
  assert.throws(() => connect(db, a.id, pair, link))
})
test('Un tercero y una pareja con invitación pendiente no pueden activar un presupuesto ajeno', () => {
  const { db, link, frame, proposal, pair } = fixture()
  const salary = row(a.id, a.id, 'entry')
  db.items = [salary]
  assert.throws(() => consume(db, link, a.id, { ...frame, from: third }, uid))
  assert.throws(() => consume(db, link, a.id, { ...frame, pair: uid() }, uid))
  consume(db, link, a.id, { ...frame, agreement: { ...proposal, status: 'active' } }, uid)
  assert.equal(db.agreements.length, 0)
  consume(db, link, a.id, { ...frame, agreement: { ...proposal } }, uid)
  consume(
    db,
    link,
    a.id,
    {
      ...frame,
      agreement: { ...proposal, status: 'active' },
      rows: [
        row(b.id, proposal.id, 'entry'),
        row(b.id, a.id, 'settings'),
        row(b.id, pair.id, 'cycle'),
        row(a.id, pair.id, 'message'),
      ],
    },
    uid,
  )
  assert.equal(db.agreements[0].status, 'pending')
  assert.deepEqual(db.items, [salary])
})
test('Intercambio · aceptación de propuesta propia, edición, borrado, reintento y cierre', () => {
  const { db, link, frame, pair, proposal } = fixture()
  const mine = { ...proposal, creator: a.id }
  db.agreements = [mine]
  const message = row(b.id, pair.id, 'message')
  const salary = row(a.id, a.id, 'entry')
  const projected = {
    ...row(a.id, mine.id, 'entry'),
    body: { source: salary.id, amount: 1049, account: 'secreto' },
  }
  db.items = [salary, projected]
  const v = { ...frame, agreement: { ...mine, status: 'active' as const }, rows: [message] }
  consume(db, link, a.id, v, uid)
  consume(db, link, a.id, v, uid)
  assert.equal(mine.status, 'active')
  assert.equal(db.items.length, 3)
  assert.deepEqual(produce(db, link, a.id).rows[0].body, { amount: 1049 })
  consume(db, link, a.id, { ...v, rows: [{ ...message, body: { text: 'corregido' }, version: 2 }] }, uid)
  assert.ok(db.items.some((r) => r.body.text === 'corregido'))
  consume(db, link, a.id, { ...v, rows: [] }, uid)
  assert.equal(db.items.length, 2)
  disconnect(db, link, a.id, uid)
  assert.throws(() => produce(db, link, a.id))
  assert.throws(() => consume(db, link, a.id, v, uid))
  assert.ok(db.items.includes(salary))
  assert.equal(db.items.filter((r) => r.kind === 'statement').length, 1)
})
