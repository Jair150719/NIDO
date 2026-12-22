import test from 'node:test'
import assert from 'node:assert/strict'
import { type Item, type Kind, type Snapshot } from '../src/domain'
import { deliveries, inbox, planTimes, eventTime } from '../src/notices'
const now = Date.parse('2026-07-01T14:00:00Z')
const me = { id: 'A', name: 'A' },
  other = { id: 'B', name: 'B' }
function row(id: string, kind: Kind, owner = 'B', space = 'AB'): Item {
  return {
    id,
    kind,
    space,
    owner,
    version: 1,
    created_at: new Date(now - 60000).toISOString(),
    body: {},
  }
}
const snapshot = (...items: Item[]): Snapshot => ({
  me,
  pair: { id: 'AB', title: 'Nido', members: [me, other], start: '2026-01-01' },
  items,
})
test('Avisos · agrupar por canal, silenciar y no repetir al sincronizar', () => {
  const s = snapshot(
    row('1', 'message'),
    row('2', 'message'),
    { ...row('3', 'message'), body: { category: 'Gestos' } },
    row('4', 'event'),
  )
  assert.deepEqual(deliveries(s, {}, new Set(), now), [2, 1, 1, 0, 0])
  assert.deepEqual(deliveries(s, { muted: ['Gestos'] }, new Set(['1', '4']), now), [1, 0, 0, 0, 0])
  assert.deepEqual(deliveries(s, { quiet: true }, new Set(), now), [0, 0, 0, 0, 0])
  assert.ok(inbox(s, { until: new Date(now).toISOString() }, now).every((n) => !n.fresh))
  s.items.push({ ...row('5', 'moment'), body: { end: new Date(now + 100).toISOString() } })
  assert.deepEqual(deliveries(s, {}, new Set(), now), [0, 0, 0, 0, 0])
  assert.deepEqual(deliveries(s, {}, new Set(), now + 101), [2, 1, 1, 0, 0])
})
test('Avisos · otra identidad, cartas futuras, ciclo y finanzas no aparecen en la bandeja', () => {
  const s = snapshot(
    row('1', 'entry', 'A', 'A'),
    row('2', 'cycle'),
    row('3', 'message', 'C', 'CD'),
    row('4', 'message', 'C'),
    { ...row('5', 'letter'), unlock: new Date(now + 500).toISOString() },
    row('6', 'message', 'A'),
  )
  assert.equal(inbox(s, {}, now).length, 0)
  assert.deepEqual(
    inbox(s, {}, now + 600).map((n) => n.item.id),
    ['5'],
  )
  assert.equal(inbox({ ...s, me: { id: 'C', name: 'C' } }, {}, now + 600).length, 0)
})
test('Recordatorio · hora de Lima, cambio de hora, cancelación y retirada de permisos', () => {
  const event = {
    ...row('1', 'event'),
    body: { date: '2026-07-01', hour: '10:00', zone: 'America/Lima' },
  }
  const s = snapshot(event, event)
  assert.equal(eventTime(event.body), now + 3600000)
  assert.ok(Number.isNaN(eventTime({ date: '2026-03-08', hour: '02:30', zone: 'America/New_York' })))
  assert.deepEqual(planTimes(s, { remindBefore: 15 }, now), [now + 45 * 60000])
  assert.deepEqual(planTimes(s, { remindBefore: 0 }, now), [])
  assert.deepEqual(planTimes(s, { muted: ['Planes'] }, now), [])
  assert.deepEqual(planTimes({ ...s, pair: undefined }, {}, now), [])
  assert.deepEqual(planTimes({ ...s, me: { id: 'C', name: 'C' } }, {}, now), [])
})
