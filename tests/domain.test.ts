import assert from 'node:assert/strict'
import test from 'node:test'
import {
  Body,
  cents,
  Flow,
  forecasts,
  Item,
  merge,
  month,
  project,
  Snapshot,
  split,
  summary,
  today,
  together,
  valid,
  visible,
} from '../src/domain'
import { Outbox } from '../src/outbox'
const r = (kind: Flow, n: number, other: Body = {}): Body => ({
  kind,
  amount: n * 100,
  date: '2026-07-15',
  status: 'Confirmado',
  ...other,
})
const pair = {
  id: 'ab',
  start: '2024-01-01',
  members: [
    { id: 'a', name: 'A' },
    { id: 'b', name: 'B' },
  ],
  title: 'Casa',
}
const a: Snapshot = {
  me: pair.members[0],
  pair,
  items: [],
  agreement: { id: 'fund', status: 'active', couple: 'ab', creator: 'a', body: { mode: 'Mixta' } },
}
const b = { ...a, me: pair.members[1] }
const personal: Item = {
  id: 'personal',
  owner: 'a',
  space: 'a',
  kind: 'entry',
  body: r('expense', 1200, { text: 'privado', account: 'solo yo', date: '2026-06-15' }),
  version: 0,
}
test('Personal · sueldo, extra y reserva', () => {
  const s = summary([
    r('initial', 0),
    r('income', 2500),
    r('income', 300),
    r('expense', 1200),
    r('reserve', 400),
  ])
  assert.deepEqual([s.income, s.liquid, s.free], [280000, 160000, 120000])
  assert.equal(visible(personal, b), false)
})
test('Mixta · solo aportes', () => {
  const s = summary([r('deposit', 600), r('deposit', 400), r('expense', 350)])
  assert.deepEqual([s.liquid, s.debt, s.income], [65000, 0, 0])
})
test('Sueldos unidos · transferencias internas', () => {
  const s = summary([
    r('income', 3000),
    r('income', 2000),
    r('withdraw', 5000),
    r('deposit', 5000),
    r('expense', 1500),
    r('reserve', 500),
  ])
  assert.deepEqual([s.income, s.liquid, s.free], [500000, 350000, 300000])
})
test('Proporcional · reembolso solo confirmado', () => {
  const [x, y] = split(100000, 300000, 200000)
  assert.deepEqual([x, y], [60000, 40000])
  const rows = [r('expense', 1000, { paid: 100000, share: x }), r('settle', 150, { paid: 0 })]
  assert.equal(summary(rows).debt, 40000)
  rows[1].confirmed = true
  assert.deepEqual([summary(rows).debt, summary(rows).spent], [25000, 100000])
})
test('Compromiso sustituido por pago y límite superado', () => {
  const rows = [r('expense', 200), r('expense', 100, { status: 'Pendiente' })]
  assert.equal(summary(rows).margin(80000), 50000)
  rows[1].status = 'Confirmado'
  assert.equal(summary(rows).margin(80000), 50000)
  assert.equal(summary(rows).margin(10000), -20000)
})
test('Transición de junio a julio, proyección única y cierre', () => {
  const shared = { ...personal, space: 'fund', body: project(personal) }
  assert.equal(visible(shared, b), true)
  assert.equal(shared.body.text, undefined)
  assert.equal(shared.body.account, undefined)
  assert.equal(summary([shared.body, shared.body]).spent, 120000)
  assert.equal(visible({ ...personal, id: 'otra' }, b), false)
  assert.equal(visible(shared, { ...a, agreement: undefined }), false)
  assert.equal(visible(personal, { ...a, pair: undefined }), true)
})
test('Centavos exactos, sobrante y reparto cero', () => {
  assert.deepEqual(split(cents('10,01'), 1, 1), [501, 500])
  assert.throws(() => split(22, 0, 0))
  assert.throws(() => cents('0.001'))
})
test('Calendario, zona, bisiestos y último día', () => {
  assert.equal(month('2024-01-31', 1), '2024-02-29')
  assert.equal(together('2024-02-29', '2025-02-28').years, 1)
  assert.equal(today('America/Lima', new Date('2026-04-01T04:59Z')), '2026-03-31')
  assert.equal(valid('2026-02-29'), false)
})
test('Pago de tarjeta y devolución no aumentan el consumo', () => {
  const s = summary([r('credit', 90), r('paycard', 90), r('refund', 10)])
  assert.deepEqual([s.spent, s.credit, s.liquid], [8000, 0, -8000])
})
test('Reintento sin conexión, conflicto de versión y revocación', () => {
  const msg: Item = { ...personal, kind: 'message', space: 'ab', body: { text: 'Hola' } }
  const list = merge([], msg, a)
  assert.equal(merge(list, msg, a).length, 1)
  assert.throws(() => merge(list, { ...msg, body: { text: 'edición concurrente' } }, a))
  assert.throws(() => merge([], msg, { ...a, pair: undefined }))
})
test('Cola de texto · desconexión, idempotencia y pérdida de membresía', async () => {
  const box = new Outbox()
  const m: Item = { ...personal, kind: 'message', space: 'ab', body: { text: 'Prueba' } }
  box.add(m)
  box.add(m)
  await box.flush(a, async () => {
    throw Error('offline')
  })
  assert.equal(box.pending(a).length, 1)
  assert.equal(box.pending(b).length, 0)
  let count = 0
  await box.flush(a, async () => count++)
  await box.flush(a, async () => count++)
  assert.equal(count, 1)
  box.add(m)
  await box.flush({ ...a, pair: undefined }, async () => count++)
  assert.equal(count, 1)
  assert.equal(box.pending(a).length, 0)
})
test('Demo · partir del mismo día original en cada previsión', () => {
  const planned = forecasts({
    ...personal,
    body: { ...personal.body, date: '2028-01-31', repeat: 'Mensual', occurrences: 3 },
  })
  assert.deepEqual(
    planned.map((i) => i.date),
    ['2028-02-29', '2028-03-31'],
  )
  assert.equal(summary(planned).pending, 240000)
})
import { entriesFor, trend, breakdown, inGroup } from '../src/insights'
test('Cambiar la vista no mueve ni expone movimientos personales', () => {
  const shared = { ...personal, id: 'share', space: 'fund', body: r('deposit', 80) }
  const partner = { ...personal, id: 'private-b', owner: 'b', space: 'b', body: r('income', 4000) }
  const items = [shared, personal, partner]
  const saved = JSON.stringify(items)
  const user = { ...a, items }
  const other = { ...b, items }
  assert.deepEqual(entriesFor(user, false, '2026-07-01'), [personal])
  assert.deepEqual(entriesFor(other, false, '2026-07-01'), [partner])
  assert.deepEqual(entriesFor(user, true, '2026-07-01'), [shared])
  assert.deepEqual(entriesFor(other, true, '2026-07-01'), [shared])
  assert.deepEqual(entriesFor({ ...user, agreement: undefined }, true, '2026-07-01'), [])
  assert.deepEqual(
    entriesFor({ ...user, agreement: { ...a.agreement!, status: 'pending' } }, true, '2026-07-01'),
    [],
  )
  assert.deepEqual(
    entriesFor(
      { ...user, agreement: { ...a.agreement!, body: { date: '2026-07-20' } } },
      true,
      '2026-07-01',
    ),
    [],
  )
  assert.equal(JSON.stringify(items), saved)
})
test('Gráficos · seis meses, pendientes, devoluciones y aportes aislados', () => {
  const rows = [
    r('expense', 50, { category: 'Citas' }),
    r('income', 600),
    r('credit', 25, { category: 'Comida' }),
    r('refund', 12, { category: 'Citas' }),
    r('deposit', 40),
    r('expense', 450, { status: 'Anulado' }),
    r('expense', 20, { status: 'Pendiente' }),
    r('reserve', 30),
    r('paycard', 25),
  ].map((body, i) => ({ ...personal, id: String(i), body }))
  const points = trend(rows, '2026-07-31')
  assert.equal(points.length, 6)
  assert.equal(points[0].date, '2026-02-01')
  assert.deepEqual(points[5], { date: '2026-07-01', income: 60000, spent: 6300, contributed: 4000 })
  assert.deepEqual(breakdown(rows, 'Egresos'), [
    { name: 'Citas', value: 3800 },
    { name: 'Comida', value: 2500 },
  ])
  assert.equal(rows.filter((i) => inGroup(i, 'Pendientes')).length, 1)
  assert.equal(rows.filter((i) => inGroup(i, 'Ingresos')).length, 1)
})
