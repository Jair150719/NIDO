import { webkit, devices } from 'playwright'
import assert from 'node:assert/strict'
const browser = await webkit.launch()
const p = await browser.newPage({ ...devices['iPhone 15'] })
const errors = []
p.on('pageerror', (e) => {
  console.error(e)
  errors.push(e)
})
p.setDefaultTimeout(8000)
const tap = async (t) => {
  await p.getByText(t, { exact: true }).first().tap()
  await p.waitForTimeout(180)
}
const fill = (name, text) => p.getByLabel(name, { exact: true }).fill(text)
try {
  await p.goto('http://localhost:3000/?local=1')
  await p.getByText('Crear perfil', { exact: true }).waitFor()
  assert.equal(await p.locator('link[rel="apple-touch-icon"]').count(), 1)
  await p.screenshot({ path: '/tmp/nido-webkit-profile.png', scale: 'css' })
  await fill('Nombre', 'Luz')
  await fill('Contraseña', 'clave-de-prueba')
  await fill('Repetir contraseña', 'clave-de-prueba')
  await tap('Crear perfil')
  await p.getByRole('button', { name: 'Abrir Finanzas' }).tap()
  await tap('Ingreso')
  await fill('Importe · PEN', '2500')
  await tap('Guardar')
  await tap('Gasto')
  await fill('Importe · PEN', '16,90')
  await tap('Guardar gasto')
  await p.getByText('S/ 2,483.10', { exact: true }).waitFor()
  await p.screenshot({ path: '/tmp/nido-webkit-finance.png', scale: 'css' })
  await p.getByRole('switch', { name: 'En pareja' }).tap()
  await p.getByText('Crear código de invitación', { exact: true }).waitFor()
  await p.reload()
  await p.getByRole('button', { name: 'Abrir Finanzas' }).tap()
  await p.getByText('S/ 2,483.10', { exact: true }).waitFor()
  assert.equal(errors.length, 0)
  console.log('WebKit, perfil iPhone 15 · alta, ingresos, gastos, interruptor y persistencia OK')
} catch (e) {
  console.log((await p.locator('body').innerText()).slice(-700))
  throw e
} finally {
  await browser.close()
}
