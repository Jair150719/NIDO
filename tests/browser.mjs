import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/chromium',
  args: ['--no-sandbox'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => {
    console.error(e)
    errors.push(e)
  })
  page.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 300))
  })
  await page.goto('http://localhost:3000')
  await page.waitForTimeout(1500)
  console.log((await page.locator('body').innerText()).slice(0, 600))
  for (const [width, height] of [
    [1440, 930],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(500)
    await page.screenshot({ path: '/tmp/nido' + width + '.png', fullPage: true })
  }
  assert.equal(errors.length, 0)
} finally {
  await browser.close()
}
