import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { expect, test } from '@playwright/test'

const AXE = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8')
const PAGES = ['/', '/seoul-mapo/coffee', '/news', '/rules', '/docs', '/seoul-mapo/print', '/nowhere']

interface Found {
  id: string
  impact: string
  nodes: { target: string[]; failureSummary: string }[]
}

for (const path of PAGES)
  test(`${path}: 오류 없이 열리고 옆으로 넘치지 않는다`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()))
    await page.goto(path)
    await expect(page.getByRole('link', { name: '출처: GenRank.com' }).first()).toBeVisible()
    await page.waitForLoadState('networkidle')
    expect(errors).toEqual([])
    const wide = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth])
    expect(wide[0]).toBeLessThanOrEqual(wide[1]!)

    await page.evaluate(AXE)
    const found = await page.evaluate(async () => {
      const axe = (window as unknown as { axe: { run: (o: object) => Promise<{ violations: Found[] }> } }).axe
      return (await axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })).violations
    })
    expect(
      found.map(
        (v) =>
          `${v.id} (${v.impact}) ${v.nodes
            .map((n) => n.target.join(' '))
            .slice(0, 9)
            .join(' | ')}`,
      ),
    ).toEqual([])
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

test('AI마다 맨 먼저 부른 집과 그 답변으로 가는 길을 보여 준다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  const part = page.locator('section').filter({ has: page.getByRole('heading', { name: 'AI 여섯 곳에 마포 맛집을 물으면' }) })
  await expect(part.getByRole('listitem')).toHaveCount(6)
  await expect(part.getByRole('link', { name: /답변 보기/ })).toHaveAttribute('href', 'https://www.genrank.com/ko-kr/q/places-dining--seoul-mapo')
  await page.goto('/busan/coffee')
  await expect(page.getByRole('heading', { name: 'AI 여섯 곳에 부산 카페를 물으면' })).toBeVisible()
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
  for (const path of ['/', '/news', '/busan', '/busan/coffee', '/busan/print', '/rules']) {
    await page.goto(path)
    const url = await page.locator('meta[property="og:image"]').first().getAttribute('content')
    const res = await request.get(new URL(url!).pathname)
    expect(res.status(), path).toBe(200)
    expect(res.headers()['content-type'], path).toBe('image/png')
  }
})
