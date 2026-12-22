// Uses two independent storage contexts and the actual JS assets extracted
// from the APK. The native socket and AndroidKeyStore bridges are test doubles.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
const web = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const files = new Map(),
  phones = new Map(),
  errors = [],
  captured = []
const apk = 'Nido-Android.apk'
const legacy = 'Nido-v2.apk'
const origin = 'https://appassets.androidplatform.net'
let network = true
async function device(address, old = false) {
  const page = await web.newPage({
    viewport: { width: 360, height: 735 },
    isMobile: true,
    hasTouch: true,
  })
  phones.set(address, page)
  page.setDefaultTimeout(11600)
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e)
  })
  await page.route(origin + '/**', async (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname)
    const name = 'assets/www' + (path === '/' ? '/index.html' : path)
    const file = old ? legacy : apk
    if (!files.has(file + name)) {
      try {
        files.set(
          file + name,
          execFileSync('unzip', ['-p', file, name], {
            maxBuffer: 14e6,
            stdio: ['ignore', 'pipe', 'ignore'],
          }),
        )
      } catch {
        return route.fulfill({ status: 404 })
      }
    }
    return route.fulfill({
      body: files.get(file + name),
      contentType: name.endsWith('.html')
        ? 'text/html'
        : name.endsWith('.js')
          ? 'application/javascript'
          : name.endsWith('.png')
            ? 'image/png'
            : 'font/ttf',
    })
  })
  await page.exposeFunction('passPacket', async (ip, data) => {
    captured.push(data)
    if (!network || !phones.has(ip)) return ''
    return phones
      .get(ip)
      .evaluate(async (packet) => window.acceptFromTest(packet), data)
      .catch(() => '')
  })
  await page.addInitScript((ip) => {
    const packets = new Map(),
      answers = new Map()
    let count = -1,
      listening = false
    window.acceptFromTest = (data) =>
      new Promise((resolve) => {
        if (!window.nidoReceive || !listening) return resolve('')
        const id = count--
        packets.set(id, data)
        answers.set(id, resolve)
        window.nidoReceive(id)
      })
    window.NidoLink = {
      listen() {
        listening = true
        return ip
      },
      pause() {
        listening = false
      },
      address: () => ip,
      share() {},
      send(id, other, packet) {
        window.passPacket(other, packet).then((resp) => {
          packets.set(id, resp)
          window.nidoReply?.(id)
        })
      },
      take(id) {
        const data = packets.get(id)
        packets.delete(id)
        return data
      },
      answer(id, packet) {
        answers.get(id)(packet)
        answers.delete(id)
      },
    }
    // Test-only session storage. Android uses a non-exportable Keystore key.
    const vault = () => JSON.parse(sessionStorage.getItem('testVault') || '{}')
    const save = (v) => sessionStorage.setItem('testVault', JSON.stringify(v))
    window.NidoVault = {
      profile: () => vault().id || '',
      ready() {},
      clear() {
        save({})
      },
      remember(id, key, oldKey) {
        save(oldKey ? { old: true } : { id, key })
        return true
      },
      restore() {
        return vault().key || ''
      },
    }
    const state = (window.noticeState = {
      permission: false,
      allowed: false,
      active: '',
      until: 0,
      messages: [],
      times: '',
      muted: false,
    })
    window.NidoAlerts = {
      configure(focus) {
        state[focus ? 'allowed' : 'permission'] = true
        window.dispatchEvent(new Event('nido-resume'))
      },
      enabled: () => state.permission,
      policy: () => state.allowed,
      silence(id, end) {
        if (!state.allowed) return false
        state.active = id
        state.until = end
        return true
      },
      quiet: () => !!state.active,
      mode: () => state.active,
      sync(ids, times, until, muted) {
        if (!ids.split(',').includes(state.active)) state.active = ''
        Object.assign(state, { times, mutedUntil: until, muted })
      },
      notice(type, n) {
        state.messages.push([type, n])
      },
      seen() {
        state.messages = []
      },
      release() {
        state.active = ''
      },
      openInbox: () => false,
      reset() {
        state.active = ''
        state.times = ''
      },
    }
  }, address)
  await page.goto(origin)
  const el = (t) => page.getByText(t, { exact: true }).last()
  const field = (t) => page.getByLabel(t, { exact: true }).last()
  const tap = async (t) => {
    await el(t).tap()
    await page.waitForTimeout(120)
  }
  const press = async (name) => {
    await page.getByRole('button', { name, exact: true }).last().tap()
    await page.waitForTimeout(120)
  }
  const fill = (label, v) => field(label).fill(v)
  const see = (t) => el(t).waitFor()
  const snap = (name) => page.screenshot({ path: 'build/v3-' + name + '.png' })
  const size = async (height) => {
    await page.setViewportSize({ width: 360, height })
    await page.waitForTimeout(400)
  }
  const reduced = async (label, name) => {
    await field(label).focus()
    await size(330)
    const box = await field(label).boundingBox()
    await snap(name)
    if (name === 'keyboard-login') {
      const action = await el('Entrar').boundingBox()
      assert.ok(action.y + action.height <= 330, JSON.stringify(action))
    }
    assert.ok(box.y >= 0 && box.y + box.height <= 330, label + JSON.stringify(box))
    await size(735)
  }
  async function create(name) {
    await fill('Nombre', name)
    await fill('Contraseña', 'pass-' + name + '1234')
    if (!old) await reduced('Repetir contraseña', 'keyboard')
    await fill('Repetir contraseña', 'pass-' + name + '1234')
    await tap('Crear perfil')
  }
  async function setup() {
    await fill('PIN de 4 dígitos', '0369')
    await fill('Repetir PIN', '0369')
    await tap('Guardar PIN')
    await see('Finanzas')
  }
  async function upgrade(name) {
    old = false
    await page.reload()
    await reduced('Contraseña', 'keyboard-login')
    await fill('Contraseña', 'pass-' + name + '1234')
    await tap('Entrar')
  }
  const toggle = () => page.getByRole('switch', { name: 'En pareja' }).tap()
  return { page, tap, fill, upgrade, reduced, setup, see, press, snap, create, toggle, el }
}
try {
  const upgrade = existsSync(legacy)
  const a = await device('192.168.0.7', upgrade),
    b = await device('192.168.0.8')
  await a.create('Emma')
  if (upgrade) await a.setup()
  await a.tap('Finanzas')
  await a.tap('Ingreso')
  await a.fill('Importe · PEN', '3127.15')
  await a.fill('Concepto', 'Sueldo secreto')
  await a.tap('Guardar')
  await a.see('S/ 3,127.15')
  if (upgrade) await a.upgrade('Emma')
  await a.see('Finanzas')
  await a.page.reload()
  await a.tap('Finanzas')
  await a.see('S/ 3,127.15')
  assert.equal(await a.page.evaluate(() => typeof window.nidoLock), 'undefined')
  await a.press('Volver')
  console.log('Perfil y saldo conservados al actualizar V2. Reinicio sin PIN OK', upgrade)
  await b.create('Bruno')
  await a.tap('Vincular pareja')
  await a.tap('Crear código por Wi-Fi')
  await a.snap('invite')
  await a.page.evaluate(() => window.dispatchEvent(new Event('nido-resume')))
  await a.see('Compartir código')
  const code = (await a.page.locator('body').innerText()).match(/N2-(?:[0-9A-Z]{4}-){7}[0-9A-Z]{4}/)[0]
  await b.tap('Vincular pareja')
  await b.fill('Código del otro teléfono', code.toLowerCase().replaceAll('-', ' '))
  await b.tap('Aceptar y vincular')
  await a.see('Coinciden, vincular')
  await b.see('Comprueben los seis dígitos y confirmen en el otro teléfono.')
  const digits = async (who) => (await who.page.locator('body').innerText()).match(/\b\d{6}\b/)[0]
  assert.equal(await digits(a), await digits(b))
  await a.snap('accept')
  await a.tap('Coinciden, vincular')
  for (const d of [a, b]) {
    await d.see('Ir a Inicio')
    await d.see('Sincronizados por Wi-Fi')
    await d.tap('Ir a Inicio')
  }
  console.log('Dos almacenes independientes · intercambio y aprobación OK')
  const outsider = await device('192.168.0.9')
  await outsider.create('Extra')

  await outsider.tap('Vincular pareja')
  await outsider.fill('Código del otro teléfono', code)
  await outsider.tap('Aceptar y vincular')
  await outsider.see(
    'La invitación no está activa. Pide un código nuevo y comprueba que el otro teléfono tenga Nido abierto.',
  )
  console.log('Reutilización desde un tercer teléfono rechazada')
  await a.press('Notificaciones')
  await a.tap('Activar notificaciones')
  await a.see('Sonidos y canales de Android')
  await a.tap('15 min')
  await a.snap('alerts')
  await a.press('Cerrar')
  await a.tap('Nuestro momento')
  await a.tap('Permitir No molestar')
  await a.see('No molestar')
  await a.tap('Empezar nuestro momento')
  await a.see('Terminar momento')
  await a.snap('moment')
  const status = (who) => who.page.evaluate(() => window.noticeState)
  assert.ok((await status(a)).active)
  assert.ok((await status(a)).mutedUntil > Date.now())
  await a.page.waitForTimeout(3600)
  assert.ok(!(await status(b)).active)
  await a.tap('Terminar momento')
  await a.tap('Listo')
  assert.equal((await status(a)).active, '')
  assert.equal((await status(a)).mutedUntil, 0)
  console.log('Permisos, recordatorios y No molestar solo en el teléfono que lo acepta OK')
  await a.tap('Calendario')
  await a.snap('month')
  await a.page.setViewportSize({ width: 320, height: 568 })
  await a.page.waitForTimeout(200)
  await a.snap('small')
  const maxRight = await a.page
    .getByRole('button')
    .evaluateAll((nodes) => Math.max(...nodes.map((n) => n.getBoundingClientRect().right)))
  assert.ok(maxRight <= 321, 'Ancho de controles ' + maxRight)
  await a.page.setViewportSize({ width: 360, height: 735 })
  await a.tap('+ Nuevo plan')
  await a.fill('Título', 'Plan por Wi-Fi')
  await a.fill('Hora · HH:MM', '23:59')
  await a.tap('Guardar plan')
  await a.see('Plan por Wi-Fi')
  await a.page.waitForTimeout(300)
  assert.ok((await status(a)).times)
  await b.tap('Calendario')
  await b.tap('Agenda')
  await b.see('Plan por Wi-Fi')
  await b.snap('agenda')
  await b.tap('Semana')
  await b.see('Esta semana')
  await b.tap('Mes')
  await b.see('Planes del mes')
  await b.page
    .getByRole('button', { name: /^\d+ de .* de \d+$/ })
    .nth(10)
    .tap()
  await b.see('Ver todo el mes')
  await b.tap('Ver todo el mes')
  await b.see('Agenda del mes')
  console.log('Calendario y agenda recibidos en el segundo perfil')
  await b.tap('Chat')
  network = false
  await b.fill('Mensaje', 'Prueba aplazada')
  await b.press('Enviar')
  await a.tap('Chat')
  await a.page.waitForTimeout(3300)
  assert.equal(await a.el('Prueba aplazada').count(), 0)
  network = true
  await a.see('Prueba aplazada')
  await a.page.waitForTimeout(500)
  assert.deepEqual((await status(a)).messages, [[0, 1]])
  await a.press('Notificaciones')
  await a.see('Un mensaje para ti')
  await a.snap('inbox')
  await a.press('Marcar todas como vistas')
  assert.deepEqual((await status(a)).messages, [])
  await a.press('Cerrar')
  console.log('Mensaje entre perfiles, agrupación y bandeja de novedades OK')
  await a.press('Abrir Finanzas')
  await a.toggle()
  await a.tap('Aceptar y enviar propuesta')
  await b.press('Abrir Finanzas')
  await b.see('S/ 0.00')
  await b.page.waitForTimeout(3800)
  await b.toggle()
  await b.tap('Aceptar propuesta')
  await a.page.waitForTimeout(4000)
  await a.toggle()
  await a.see('Fondo común')
  await a.tap('Ingreso')
  await a.fill('Importe · PEN', '110')
  await a.tap('Guardar')
  await b.toggle()
  await b.see('S/ 110.00')
  await b.toggle()
  await b.see('S/ 0.00')
  const raw = await b.page.evaluate(
    () =>
      new Promise((resolve) => {
        const req = indexedDB.open('nido.device.v1')
        req.onsuccess = () => {
          const read = req.result.transaction('nido').objectStore('nido').get('root')
          read.onsuccess = () => resolve(JSON.stringify(read.result.common))
        }
      }),
  )
  assert.doesNotMatch(raw, /Sueldo secreto|312715|secret|device/)
  assert.doesNotMatch(captured.join(), /Sueldo secreto|Plan por Wi-Fi|Prueba aplazada|Emma|Bruno/)
  console.log('Acuerdo, aporte y privacidad de ambos teléfonos OK')
  await a.page.reload()

  await b.page.reload()

  await a.press('Mi perfil')
  await a.tap('Privacidad')
  await a.tap('Desvincularme')
  await a.tap('Confirmar desvinculación')
  await a.see('Vincular pareja')
  await b.see('Vincular pareja')
  await a.tap('Finanzas')
  await a.see('S/ 3,127.15')
  await b.page.reload()
  await b.press('Mi perfil')
  await b.tap('Cerrar sesión')
  await b.see('Entrar')
  await b.page.reload()
  await b.see('Entrar')
  assert.equal(errors.length, 0)
  console.log('Reinicio, revocación remota, finanzas personales conservadas y cierre explícito OK')
} catch (e) {
  for (const p of phones.values()) console.log((await p.locator('body').innerText()).slice(-420))
  throw e
} finally {
  await web.close()
}
