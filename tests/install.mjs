import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const p = await b.newPage({ viewport: { width: 390, height: 844 } })
  p.setDefaultTimeout(12000)
  p.on('requestfailed', (r) => console.log('recurso', r.url(), r.failure()?.errorText))
  p.on('pageerror', (e) => console.error(e))
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text())
  })
  await p.goto(process.env.NIDO_TEST_URL || 'http://localhost:3000/?local=1')
  await p.getByText('Crear perfil', { exact: true }).waitFor()
  await p.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  assert.equal(await p.locator('link[rel=manifest]').getAttribute('href'), '/nido.webmanifest')
  const manifest = await p.evaluate(async () => await (await fetch('/nido.webmanifest')).json())
  assert.equal(manifest.name, 'Nido')
  assert.equal(manifest.short_name, 'Nido')
  await p.context().setOffline(true)
  await p.reload()
  await p.getByText('Crear perfil', { exact: true }).waitFor()
  await p.getByLabel('Nombre', { exact: true }).fill('Mar')
  await p.getByLabel('Contraseña', { exact: true }).fill('prueba-local-only')
  await p.getByLabel('Repetir contraseña', { exact: true }).fill('prueba-local-only')
  await p.getByText('Crear perfil', { exact: true }).click()
  await p.getByRole('button', { name: 'Abrir Finanzas' }).click()
  await p.getByText('Solo tú').waitFor()
  await p.waitForTimeout(400)
  await p.screenshot({ path: '/tmp/nido-offline.png' })
  console.log('Web instalable · apertura, recarga offline y perfil local OK')
} finally {
  await b.close()
}
