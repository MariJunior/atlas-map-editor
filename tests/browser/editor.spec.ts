import { expect, test } from '@playwright/test'
// Minimal Reactify contract, only installed via Playwright network routing.
const sdk = `window.ymaps3={ready:Promise.resolve(),import:async()=>({reactify:{bindTo:React=>({module:()=>{
const h=React.createElement
return {
YMap:({children,location,theme,behaviors})=>h('div',{'data-testid':'map','data-zoom':location.zoom,'data-theme':theme,'data-behaviors':behaviors.join(','),style:{position:'absolute',inset:0}},children),
YMapDefaultFeaturesLayer:()=>null,YMapDefaultSchemeLayer:()=>null,
YMapListener:({onClick})=>h('div',{'data-testid':'surface',style:{position:'absolute',inset:0},onClick:()=>onClick(undefined,{coordinates:[30.4,59.9]})}),
YMapMarker:({children,coordinates,onDragEnd,draggable})=>h('div',{style:{position:'absolute',top:'60%',left:(coordinates[0]===30.316?50:coordinates[0]===30.303?25:75)+'%'},onDoubleClick:()=>draggable&&onDragEnd([30.25,59.95])},children)
}}})}})}`
test.beforeEach(async ({ page }) => {
  await page.route('https://api-maps.yandex.ru/**', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: sdk }),
  )
  await page.goto('/')
  await expect(page.locator('.pin-button')).toHaveCount(3)
})
test('places a marker, edits it, undoes and restores only manual positions', async ({ page }) => {
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await button('Поставить метку').click()
  await page.getByTestId('surface').click({ position: { x: 140, y: 180 } })
  await button('Отмена').click()
  await expect(page.locator('.pin-button')).toHaveCount(3)
  await button('Добавить').click()
  await page.getByPlaceholder('Адрес или координаты').fill('59.91, 30.28')
  await button('Выбрать 59.91, 30.28').click()
  await button('Сохранить').click()
  await page.getByLabel('Название', { exact: true }).fill('Гончарный круг')
  await button('Музыка').click()
  await button('Отменить действие').click()
  await button('Повторить действие').click()
  await expect(page.locator('.card h3')).toHaveText('Гончарный круг')
  await page.waitForTimeout(450)
  await page.reload()
  await expect(button('Метка Гончарный круг')).toHaveCount(1)
  await page.locator('.pin-button').first().dblclick()
  await button('Сохранить').click()
  await expect(page.locator('footer')).toContainText('без позиций')
  await page.reload()
  await expect(page.locator('.venues')).toContainText('уточнить')
})
test('camera, preview and fullscreen preserve the same map node', async ({ page }) => {
  const map = page.getByTestId('map')
  await map.evaluate((el) => el.setAttribute('data-alive', 'yes'))
  await page.getByText('Карта', { exact: true }).click()
  await page.getByText('Кобальт').click()
  await page.getByText('Ночной режим').click()
  await expect(map).toHaveAttribute('data-theme', 'dark')
  await page.getByLabel('Масштаб числом').fill('16')
  await page.getByText('Сохранить вид').click()
  await page.getByLabel('Отдалить').click()
  await page.getByText('Просмотр', { exact: true }).click()
  await expect(map).toHaveAttribute('data-zoom', '16')
  await page.getByLabel('На весь экран').click()
  await expect(map).toHaveAttribute('data-behaviors', /scrollZoom/)
  await page.keyboard.press('Escape')
  await expect(page.locator('.full')).toHaveCount(0)
  await expect(map).toHaveAttribute('data-alive', 'yes')
  await page.getByText('Редактировать').click()
  await expect(map).toHaveAttribute('data-zoom', '15')
  await page.getByText('Кнопка полного экрана').click()
  await expect(page.getByLabel('На весь экран')).toHaveCount(0)
})
test('responsive sheet, rotation, controls and sizes', async ({ page }) => {
  for (const width of [1920, 1440, 1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 800 })
    await expect(page.locator('.venues')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
  await page.getByLabel('На весь экран').click()
  await expect(page.locator('.sheet')).toBeVisible()
  await page.getByLabel('Изменить высоту').click()
  await expect(page.locator('.expanded')).toBeVisible()
  await page.setViewportSize({ width: 800, height: 390 })
  await page.getByLabel('Выйти из полного экрана').click()
  await expect(page.locator('.full')).toHaveCount(0)
})
test('real search UI handles provider results without storing them', async ({ page }) => {
  await page.route('**/api/suggest', (route) =>
    route.fulfill({
      json: [{ title: 'Площадь', subtitle: 'Город', uri: 'ymapsbm1://geo?data=abc' }],
    }),
  )
  await page.route('**/api/geocode', (route) =>
    route.fulfill({ json: [{ title: 'Площадь', lat: 59, lon: 30 }] }),
  )
  await page.getByText('Добавить', { exact: true }).click()
  const input = page.getByPlaceholder('Адрес или координаты')
  await input.fill('Площ')
  await expect(page.getByRole('option')).toHaveCount(1)
  await input.press('ArrowDown')
  await input.press('Enter')
  await page.getByText('Сохранить', { exact: true }).click()
  await expect(page.locator('.venues')).toContainText('Новая площадка')
  await expect(page.locator('footer')).toContainText('без позиций')
})
test('swiping, browser back and duplicate placement', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.getByLabel('На весь экран').click()
  const handle = page.getByLabel('Изменить высоту')
  const drag = async (dy: number) => {
    const box = await handle.boundingBox()
    if (!box) throw Error('Missing handle')
    const y = box.y + 10
    await page.mouse.move(100, y)
    await page.mouse.down()
    await page.mouse.move(100, y + dy, { steps: 10 })
    await page.mouse.up()
  }
  await drag(-75)
  await expect(page.locator('.expanded')).toHaveCount(1)
  await drag(68)
  await expect(page.locator('.expanded')).toHaveCount(0)
  await drag(68)
  await expect(page.locator('.sheet')).toHaveCount(0)
  await page.goBack()
  await expect(page.getByLabel('На весь экран')).toBeVisible()
  await page.getByText('Добавить', { exact: true }).click()
  const input = page.getByPlaceholder('Адрес или координаты')
  await input.fill('59.94 30.316')
  await input.press('Enter')
  await expect(page.getByText('Здесь уже есть площадка')).toBeVisible()
  await expect(page.getByText('Сохранить', { exact: true })).toBeDisabled()
  await expect(page.getByLabel('На весь экран')).toHaveCount(0)
})
