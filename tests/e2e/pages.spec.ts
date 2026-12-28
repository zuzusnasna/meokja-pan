import { expect, test } from '@playwright/test'
import { hurdles } from './axe'

const SHOP = `/seoul-mapo/${encodeURIComponent('마포옥')}`
const PAGES = [
  ...['/', '/seoul-mapo/coffee', '/seoul-mapo/ask', '/seoul-mapo/match', SHOP, '/seoul-mapo/print'],
  ...['/league', '/news', '/rules', '/docs', '/seoul-mapo/nowhere', '/nowhere'],
]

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

test('질문마다 주소가 있고, AI 여섯 곳의 답을 원문으로 가는 길과 함께 나란히 보여 준다', async ({ page, request }) => {
  await page.goto('/seoul-mapo')
  await page.getByRole('link', { name: 'AI 여섯 곳의 답 모두 보기' }).click()
  await expect(page).toHaveURL('/seoul-mapo/ask')
  await expect(page).toHaveTitle(/^“마포 맛집 추천해 줘”에 AI 여섯 곳이 한 답/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('“마포 맛집 추천해 줘”')
  const answers = page.getByRole('list', { name: 'AI마다 한 답' })
  await expect(answers.locator('> li'), 'AI마다 하나').toHaveCount(6)
  await expect(answers.getByRole('heading', { level: 2 })).toHaveText(['GPT', '클로드', '제미나이', '구글 AI 개요', '네이버 AI 브리핑', '네이버 AI 탭'])
  for (const link of await answers.getByRole('link', { name: /답변 원문$/ }).all())
    await expect(link).toHaveAttribute('href', /^https:\/\/www\.genrank\.com\/ko-kr\/q\/places-.+--seoul-mapo$/)
  await expect(page.getByRole('link', { name: '이 답으로 깐 판에서 한 판' })).toHaveAttribute('href', '/seoul-mapo')
  const others = page.locator('section').filter({ has: page.getByRole('heading', { name: '마포에서 물은 다른 질문' }) })
  await expect(others.getByRole('link').first()).toHaveText('마포 카페 추천해 줘')
  await expect(others.getByRole('link').first()).toHaveAttribute('href', '/seoul-mapo/coffee/ask')
  await expect(others.getByRole('link', { name: /맛집/ }), '지금 보고 있는 질문은 빼고 보여 준다').toHaveCount(0)

  const html = await (await request.get('/seoul-mapo/coffee/ask')).text()
  expect([...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => new URL(m[1]!).pathname)).toEqual(['/seoul-mapo/coffee/ask'])
})

test('판이 있는 쪽과 다른 쪽을 오가도 스크립트 오류가 나지 않는다', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/seoul-mapo')
  await expect(page.getByRole('button', { name: '주사위 굴리기' })).toBeVisible()
  await page.getByRole('link', { name: 'AI 여섯 곳의 답 모두 보기' }).click()
  await expect(page).toHaveURL('/seoul-mapo/ask')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('“마포 맛집 추천해 줘”')
  await page.getByRole('link', { name: '이 답으로 깐 판에서 한 판' }).click()
  await expect(page).toHaveURL('/seoul-mapo')
  await page.getByRole('button', { name: '주사위 굴리기' }).click()
  await expect(page.getByText('1/8라운드')).toBeVisible()
  expect(errors).toEqual([])
})

test('동네 쪽에서 같은 회사의 두 AI가 같은 집을 댄 횟수를 네모로 세어 본다', async ({ page }) => {
  for (const [path, what] of [
    ['/seoul-mapo', '맛집'],
    ['/busan/coffee', '카페'],
  ] as const) {
    await page.goto(path)
    const part = page.getByRole('region', { name: /번 물었더니/ })
    await expect(part.getByRole('heading', { name: new RegExp(`^네이버의 두 AI가 같은 ${what}[을를] 먼저 댄 건 \\d+번 가운데 \\d+번$`) })).toBeVisible()
    await expect(part.getByRole('img', { name: /^네이버 AI 브리핑과 네이버 AI 탭, \d+번 가운데 \d+번 같음$/ })).toBeVisible()
    await expect(part.getByRole('img', { name: /^제미나이와 구글 AI 개요, \d+번 가운데 \d+번 같음$/ })).toBeVisible()
  }
})

test('소식의 머리기사는 같은 회사의 두 AI가 얼마나 다른지이고, 가장 많이 나온 집마다 근거를 단다', async ({ page }) => {
  await page.goto('/news')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^네이버의 두 AI에게 똑같이 물었더니, 같은 밥집을 먼저 댄 건 \d+번 가운데 \d+번$/)
  const pairs = page.getByRole('table', { name: 'AI 둘이 맨 먼저 댄 밥집이 같았던 비율' })
  await expect(pairs.locator('td').filter({ hasText: '%' }), 'AI 여섯이면 짝은 열다섯이다').toHaveCount(15)
  await expect(page.getByRole('heading', { name: /^같은 AI에게 네 번 물었더니, 네 번 다 같은 밥집을 댄 경우는 \d+%$/ })).toBeVisible()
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
  const region = ['', '/coffee', '/print', '/ask', '/coffee/ask', '/match', '/coffee/match'].map((path) => `/busan${path}`)
  for (const path of ['/', '/league', '/news', '/rules', SHOP, ...region]) {
    await page.goto(path)
    const url = await page.locator('meta[property="og:image"]').first().getAttribute('content')
    const res = await request.get(new URL(url!).pathname)
    expect(res.status(), path).toBe(200)
    expect(res.headers()['content-type'], path).toBe('image/png')
  }
})

test('대국 그림의 주소에는 날짜가 있어 어제 나눈 그림과 섞이지 않는다', async ({ page }) => {
  await page.goto('/busan/match')
  const day = (await page.getByRole('heading', { level: 1 }).innerText()).match(/(\d+)월 (\d+)일/)!
  const url = await page.locator('meta[property="og:image"]').getAttribute('content')
  expect(url).toContain(`-${day[1]!.padStart(2, '0')}-${day[2]!.padStart(2, '0')}`)
})
