import { test, expect } from '@playwright/test'
test.beforeEach(async ({ page }) => {
  await page.route('https://api-maps.yandex.ru/**', (req) => req.abort())
  await page.goto('/')
  await expect(page.getByText('Карта недоступна')).toBeVisible()
})
for (const [code, expected] of [
  [403, 'Проверьте доступ'],
  [429, 'Лимит запросов'],
  [0, 'Проверьте подключение'],
] as const) {
  test('handles unavailable suggestions ' + code, async ({ page }) => {
    await page.route('**/api/suggest', (route) =>
      code ? route.fulfill({ status: code }) : route.abort(),
    )
    await page.getByPlaceholder('Адрес или координаты').fill('Невский')
    await expect(page.getByText(expected, { exact: false })).toBeVisible()
  })
}
test('image, gradient and independent style copy survive reload', async ({ page }) => {
  await page.getByText('Загрузить свою метку').click()
  await page.locator('input[type=file]').first().setInputFiles('public/workshop.svg')
  await expect(page.locator('.venues img')).toHaveCount(1)
  await page.locator('summary').first().click()
  await page.getByRole('button', { name: 'Линия', exact: true }).click()
  await page.getByText('Добавить точку').click()
  await page.getByRole('button', { name: 'Сохранить в палитру' }).click()
  await page.locator('.venues button').nth(1).click()
  await page.getByLabel('Скопировать оформление').selectOption('print')
  await expect(page.locator('.venues img')).toHaveCount(2)
  await expect(page.locator('.venues')).toContainText('Кофейня')
  await page.waitForTimeout(500)
  await page.reload()
  await expect(page.locator('.venues img')).toHaveCount(2)
  await expect(page.locator('.venues .symbol').nth(1)).toHaveCSS(
    'background-image',
    /linear-gradient/,
  )
})
