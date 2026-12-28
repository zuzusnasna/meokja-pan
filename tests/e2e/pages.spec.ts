import { expect, test } from '@playwright/test'
import { hurdles } from './axe'

const SHOP = `/seoul-mapo/${encodeURIComponent('마포옥')}`
const PAGES = ['/', '/seoul-mapo/coffee', SHOP, '/seoul-mapo/nowhere', '/news', '/rules', '/docs', '/seoul-mapo/print', '/nowhere']

for (const path of PAGES)
  test(`${decodeURIComponent(path)}: 오류 없이 열리고 옆으로 넘치지 않는다`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()))
    await page.goto(path)
    await expect(page.getByRole('link', { name: '출처: GenRank.com' }).first()).toBeVisible()
    await page.waitForLoadState('networkidle')
    expect(errors).toEqual([])
    const wide = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(wide[0]).toBeLessThanOrEqual(wide[1]!)
    expect(await hurdles(page)).toEqual([])
  })

test('자바스크립트가 꺼져 있어도 땅값표를 읽는다', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/seoul-mapo')
  await expect(page.locator('noscript p')).toHaveText(/자바스크립트를 켜야/)
  await expect(page.locator('noscript p')).toBeVisible()
  await expect(page.getByRole('heading', { name: /이번 주 마포 판에 오른 가게/ })).toBeVisible()
  await context.close()
})

test('같은 AI에게 네 번 물은 답을 주마다 견주고, 근거로 가는 길을 보여 준다', async ({ page }) => {
  for (const [path, title, question] of [
    ['/seoul-mapo', /^마포 맛집을 네 번 물었더니/, 'places-dining--seoul-mapo'],
    ['/busan/coffee', /^부산 카페를 네 번 물었더니/, 'places-cafes--busan'],
  ] as const) {
    await page.goto(path)
    const part = page.getByRole('region', { name: title })
    await expect(part.getByRole('heading', { level: 2 })).toHaveText(title)
    await expect(part.getByRole('table').locator('tbody tr'), 'AI마다 한 줄').toHaveCount(6)
    await expect(part.getByRole('table').locator('thead th[scope=col]'), '측정한 주마다 한 칸').toHaveCount(4)
    await expect(part.getByRole('link', { name: /답변 보기/ })).toHaveAttribute('href', `https://www.genrank.com/ko-kr/q/${question}`)
  }
})

test('소식의 머리기사는 네 번 물은 결과이고, 가장 많이 나온 집마다 근거를 단다', async ({ page }) => {
  await page.goto('/news')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^같은 AI에게 네 번 물었더니, 네 번 다 같은 밥집을 댄 경우는 \d+%$/)
  const heard = page.locator('section').filter({ has: page.getByRole('heading', { name: /번 물어 가장 많이 나온 밥집/ }) })
  await expect(heard.getByRole('listitem')).toHaveCount(5)
  await expect(heard.getByRole('link', { name: '근거 보기' })).toHaveCount(5)
})

test('인쇄판은 다섯 장이고 판 번호를 따라간다', async ({ page }) => {
  await page.goto('/seoul-mapo/print')
  const first = await page.locator('[data-sheet]').first().innerText()
  await expect(page.locator('[data-sheet]')).toHaveCount(5)
  await page.goto('/seoul-mapo/print?deal=2')
  await expect.poll(() => page.locator('[data-sheet]').first().innerText()).not.toBe(first)
})

test('API 명세 쪽에서 동네를 골라 바로 불러 본다', async ({ page }) => {
  await page.goto('/docs')
  await page.locator('tr[data-param-name="region"] select').selectOption('busan')
  await page.locator('tr[data-param-name="menu"] select').selectOption('coffee')
  await page.getByRole('button', { name: 'Execute' }).click()
  await expect(page.locator('.request-url')).toContainText('/api/board/busan?menu=coffee')
  const answer = page.locator('.live-responses-table')
  await expect(answer).toContainText('200')
  await expect(answer).toContainText('"shops"')
})

test('공유 그림이 실제로 열린다', async ({ page, request }) => {
  for (const path of ['/', '/news', '/busan', '/busan/coffee', '/busan/print', '/rules', SHOP]) {
    await page.goto(path)
    const url = await page.locator('meta[property="og:image"]').first().getAttribute('content')
    const res = await request.get(new URL(url!).pathname)
    expect(res.status(), path).toBe(200)
    expect(res.headers()['content-type'], path).toBe('image/png')
  }
})
