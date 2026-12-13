import { chromium } from '@playwright/test'
import { strict as assert } from 'node:assert'
import process from 'node:process'

// Run explicitly against a local dev server. Never include request URLs in test output.
const port = Number(process.env.ATLAS_PORT ?? 5173)
const browser = await chromium.launch({
  args: ['--enable-unsafe-swiftshader', '--host-resolver-rules=MAP localhost 127.0.0.1'],
})
let step = 'initialization'
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 840 } })
  page.setDefaultTimeout(15000)
  await page.goto('http://localhost:' + port)
  step = 'Yandex vector map and Reactify'
  await page.locator('.pin-button').first().waitFor({ timeout: 23000 })
  assert.equal(await page.locator('.pin-button').count(), 3)
  await page.locator('.card').waitFor()
  step = 'address search'
  await page.getByText('Добавить', { exact: true }).click()
  await page.getByPlaceholder('Адрес или координаты').fill('Санкт-Петербург Невский проспект 28')
  await page.getByRole('option').first().click()
  step = 'geocoding'
  const save = page.getByText('Сохранить', { exact: true })
  await save.click()
  step = 'drag and confirm'
  const pin = page.locator('.pin-button').last()
  await pin.waitFor()
  await page.waitForTimeout(600)
  const box = await pin.boundingBox()
  assert.ok(box)
  await page.mouse.move(box.x + 18, box.y + 18)
  await page.mouse.down()
  await page.mouse.move(box.x + 95, box.y + 55, { steps: 14 })
  await page.mouse.up()
  await save.click()
  await page.locator('.card').waitFor()
  step = 'fullscreen and mobile'
  await page.getByLabel('На весь экран').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.locator('.sheet').waitFor()
  await page.keyboard.press('Escape')
  await page.getByLabel('На весь экран').waitFor()
  process.stdout.write('Live search, drag, card and fullscreen checks passed.\n')
} catch {
  process.stderr.write('Live smoke test failed during ' + step + '.\n')
  process.exitCode = 1
} finally {
  await browser.close()
}
