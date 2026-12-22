import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
const errors = []
p.on('pageerror', (e) => {
  console.error(e)
  errors.push(e)
})
p.on('console', (m) => {
  if (m.type() === 'error') console.log(m.text().slice(0, 200))
})
p.setDefaultTimeout(4600)
const el = (t) => p.getByText(t, { exact: true }).last()
const click = async (t) => {
  await el(t).click()
  await p.waitForTimeout(130)
}
const button = async (t) => {
  await p.getByRole('button', { name: t, exact: true }).last().click()
  await p.waitForTimeout(150)
}
const check = async (t) => el(t).waitFor()
const input = async (name, value) => p.getByLabel(name, { exact: true }).last().fill(value)
const shot = async (t) => p.screenshot({ path: '/tmp/nido-' + t + '.png' })
const toggle = async () => {
  await p.getByRole('switch', { name: 'En pareja' }).click()
  await p.waitForTimeout(150)
}
try {
  await p.goto('http://localhost:3000')
  await click('Finanzas')
  await check('Solo tú')
  await shot('charts-mobile')
  await p.setViewportSize({ width: 1360, height: 940 })
  await p.waitForTimeout(400)
  await shot('charts-wide')
  await button('Ver tabla de importes')
  await check('S/ 2,100.00')
  await button('Ver gráfico')
  await p
    .getByRole('button', { name: /, ingresos S\//i })
    .first()
    .click()
  await check('S/ 1,850.00')
  await button('Ir al mes actual')
  await p.getByText('Alimentación', { exact: true }).first().click()
  await click('Ver Alimentación')
  await check('S/ 185.00')
  await toggle()
  await check('Aceptar y enviar propuesta')
  await button('Cerrar')
  console.log('Gráficos y acceso condicionado OK')
  let apk = process.env.NIDO_LEGACY_APK || 'Nido-Android.apk'
  const mapped = new Map()
  const root = 'https://appassets.androidplatform.net'
  await p.route(root + '/**', async (route) => {
    const path = decodeURIComponent(new URL(route.request().url()).pathname)
    const name = 'assets/www' + (path === '/' ? '/index.html' : path)
    if (!mapped.has(name))
      try {
        mapped.set(
          name,
          execFileSync('unzip', ['-p', apk, name], {
            maxBuffer: 12e6,
            stdio: ['ignore', 'pipe', 'ignore'],
          }),
        )
      } catch {
        await route.fulfill({ status: 404 })
        return
      }
    await route.fulfill({
      body: mapped.get(name),
      contentType: name.endsWith('.html')
        ? 'text/html'
        : name.endsWith('.js')
          ? 'application/javascript'
          : name.endsWith('.png')
            ? 'image/png'
            : 'font/ttf',
    })
  })
  await p.setViewportSize({ width: 390, height: 844 })
  await p.goto(root + '/')
  await check('Crear perfil')
  await shot('welcome')
  async function create(name, password) {
    await input('Nombre', name)
    await input('Contraseña', password)
    await input('Repetir contraseña', password)
    await click('Crear perfil')
  }
  async function logout() {
    await button('Mi perfil')
    await click('Cerrar sesión')
    await check('Entrar')
  }
  async function login(name, password) {
    await click(name)
    await input('Contraseña', password)
    await click('Entrar')
  }
  await create('Alba', 'primera-clave-local')
  await click('Finanzas')
  await click('Ingreso')
  await input('Importe · PEN', '3500.12')
  await input('Concepto', 'Ingreso confidencial')
  await click('Guardar')
  await check('S/ 3,500.12')
  await button('Volver')
  await click('Vincular pareja')
  await click('Crear código de invitación')
  const code = (await p.locator('body').innerText()).match(/\b[0-9a-f]{16}\b/)[0]
  await button('Cerrar')
  await logout()
  await click('Crear otro perfil')
  await create('Nico', 'segunda-clave-local')
  await click('Vincular pareja')
  await input('¿Recibiste un código?', code)
  await click('Aceptar y vincular')
  await click('Finanzas')
  await check('S/ 0.00')
  assert.equal(await el('Ingreso confidencial').count(), 0)
  await toggle()
  await click('Aceptar y enviar propuesta')
  await button('Volver')
  await logout()
  await login('Alba', 'segunda-clave-local')
  await check('No se pudo abrir este perfil. Revisa tu contraseña.')
  await login('Alba', 'primera-clave-local')
  await click('Finanzas')
  await toggle()
  await click('Aceptar propuesta')
  await toggle()
  await check('Fondo común')
  await check('S/ 0.00')
  assert.equal(await el('Ingreso confidencial').count(), 0)
  if (process.env.NIDO_LEGACY_APK) {
    await click('Aporte')
    await input('Importe · PEN', '3600')
    await click('Guardar')
    await toggle()
    await check('−S/ 99.88')
    apk = 'Nido-Android.apk'
    mapped.clear()
    await p.reload()
    await check('Entrar')
    await login('Alba', 'primera-clave-local')
    await click('Finanzas')
    await check('−S/ 99.88')
    await click('Movimientos')
    await click('Transferencia al fondo')
    await shot('correct-transfer')
    await click('Corregir como ingreso en pareja')
    await click('Confirmar corrección')
    await click('Resumen')
    await check('S/ 3,500.12')
    await toggle()
    await check('S/ 3,600.00')
    await shot('shared-income')
    await p.reload()
    await click('Finanzas')
    await check('S/ 3,500.12')
    assert.equal(errors.length, 0)
    console.log(
      'V2 reprodujo el saldo −S/ 99,88. V3 corrigió el descuento, mantuvo S/ 3 600 comunes y restauró S/ 3 500,12 personales.',
    )
  } else {
    await click('Transferir desde mi saldo')
    await input('Importe · PEN', '3600')
    await check('Tu disponible personal no alcanza para esta transferencia.')
    await input('Importe · PEN', '600')
    await click('Revisar transferencia')
    await click('Confirmar transferencia')
    await check('S/ 600.00')
    await toggle()
    await check('S/ 2,900.12')
    const stored = await p.evaluate(
      () =>
        new Promise((resolve, reject) => {
          const get = indexedDB.open('nido.device.v1')
          get.onsuccess = () => {
            const req = get.result.transaction('nido').objectStore('nido').get('root')
            req.onsuccess = () =>
              resolve({
                common: JSON.stringify(req.result.common),
                protected: req.result.accounts.every(
                  (a) => a.data instanceof ArrayBuffer && a.data.byteLength > 0,
                ),
              })
            req.onerror = reject
          }
          get.onerror = reject
        }),
    )
    assert.ok(stored.protected)
    assert.ok(!stored.common.includes('Ingreso confidencial') && !stored.common.includes('350012'))
    await button('Mostrar u ocultar importes')
    assert.equal(await el('S/ 2,900.12').count(), 0)
    assert.equal(await el('Ingreso confidencial').count(), 0)
    await p.reload()
    await click('Finanzas')
    await check('S/ 2,900.12')
    await click('Transferencia al fondo')
    await click('Corregir como ingreso en pareja')
    await click('Confirmar corrección')
    await check('S/ 3,500.12')
    await toggle()
    await check('S/ 600.00')
    await button('Volver')
    await logout()
    await login('Nico', 'segunda-clave-local')
    await click('Finanzas')
    await check('S/ 0.00')
    await toggle()
    await check('S/ 600.00')
    assert.equal(await el('Ingreso confidencial').count(), 0)
    await click('Gasto')
    await check('Compartido')
    await input('Importe · PEN', '125')
    await click('Guardar gasto')
    await check('S/ 475.00')
    await toggle()
    await check('S/ 0.00')
    console.log(
      'APK · dos perfiles protegidos, contraseña incorrecta, conservación, acuerdo y cambio independiente OK',
    )
    assert.equal(errors.length, 0)
  }
} catch (e) {
  await shot('error')
  console.error((await p.locator('body').innerText()).slice(-1000))
  throw e
} finally {
  await browser.close()
}
