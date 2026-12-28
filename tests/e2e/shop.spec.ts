import { expect, test, type Page } from '@playwright/test'

const SHOP = `/seoul-mapo/${encodeURIComponent('마포옥')}`
const visits = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('meokja-pan:1:visits') ?? '[]') as { slug: string }[])

test('가게마다 주소가 있고, AI가 몇 번 불렀는지와 원문으로 가는 길을 보여 준다', async ({ page, request }) => {
  await page.goto('/seoul-mapo')
  await page
    .locator('#streets')
    .getByRole('link', { name: /^마포옥, AI가 \d+번 부른 집$/ })
    .click()
  await expect(page).toHaveURL(SHOP)
  await expect(page).toHaveTitle(/마포옥/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('마포옥')
  await expect(page.getByRole('table').getByRole('columnheader'), 'AI마다 한 칸').toHaveCount(6)
  await expect(page.getByRole('link', { name: 'GenRank.com에서 이 가게가 나온 답변 보기' })).toHaveAttribute('href', /^https:\/\/www\.genrank\.com\/ko-kr\/e\//)

  const html = await (await request.get(SHOP)).text()
  const canonical = [...html.matchAll(/<link rel="canonical" href="([^"]+)"/g)].map((m) => m[1]!)
  expect(canonical, '검색 로봇이 받는 HTML에 대표 주소가 하나다').toEqual([expect.stringMatching(new RegExp(`${SHOP}$`))])
})

test('가게 쪽에서 한 판을 누르면 그 집이 나온 판이 깔린다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  const today = (await page.locator('[data-cell]').allInnerTexts()).join()
  const names = await page.locator('#streets li > a').evaluateAll((all) => all.map((a) => [a.getAttribute('href')!, a.textContent!] as const))
  const missing = names.find(([, sign]) => !today.replace(/\s/g, '').includes(sign.replace(/\s|\d.*$/g, '')))!
  await page.goto(missing[0])
  await page.getByRole('link', { name: '이 집이 나온 판에서 한 판' }).click()
  await expect(page.locator('[data-go=start]')).toBeVisible()
  const sign = missing[1].replace(/\s|\d.*$/g, '')
  await expect.poll(async () => (await page.locator('[data-cell]').allInnerTexts()).join().replace(/\s/g, '')).toContain(sign)
})

test('판에 없는 가게는 404로 알리고 다른 동네로 잇는다', async ({ page }) => {
  const res = await page.goto('/seoul-mapo/nowhere')
  expect(res!.status()).toBe(404)
  await expect(page.getByRole('heading', { name: '이번 주 판에는 없는 집입니다' })).toBeVisible()
  await expect(page.getByRole('link', { name: '부산', exact: true })).toBeVisible()
})

test('다녀온 집에 발도장을 찍으면 첫 화면에서 센다', async ({ page }) => {
  await page.goto(SHOP)
  const button = page.getByRole('button', { name: '마포옥, 다녀왔어요' })
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
  await page.goto('/seoul-mapo')
  await expect(page.getByRole('region', { name: '다시 오면 볼 것' })).toContainText('20곳 중 1곳')
  await page.locator('#streets').getByRole('button', { name: '마포옥, 다녀왔어요' }).click()
  await expect(page.getByRole('region', { name: '다시 오면 볼 것' })).toContainText('20곳 중 0곳')
  expect(await visits(page)).toEqual([])
})

test.describe('지난번에 갈 집을 고르고 다시 오면', () => {
  test.beforeEach(({ page }) =>
    page.addInitScript(() => {
      if (localStorage.getItem('meokja-pan:1:treats')) return
      const treat = {
        at: Date.now() - 86_400_000,
        region: 'seoul-mapo',
        nick: '마포',
        shop: '마포옥',
        slug: '마포옥-seoul-mapo',
        winner: '민수',
        payer: '지영',
      }
      localStorage.setItem('meokja-pan:1:treats', JSON.stringify([treat]))
    }),
  )

  test('다녀왔는지 묻고, 발도장을 찍으면 더 묻지 않는다', async ({ page }) => {
    await page.goto('/')
    const diary = page.getByRole('region', { name: '다시 오면 볼 것' })
    await expect(diary).toContainText('지난번에 고른 마포옥, 다녀왔나요?')
    await expect(diary).toContainText(/지영이 1번 쐈습니다/)
    await diary.getByRole('button', { name: '발도장 찍기' }).click()
    await expect(diary).toContainText('20곳 중 1곳')
    await expect(diary).not.toContainText('다녀왔나요?')
    await page.reload()
    await expect(diary).toContainText('20곳 중 1곳')
    await expect(diary).not.toContainText('다녀왔나요?')
  })

  test('안 갔다고 하면 발도장 없이 넘어간다', async ({ page }) => {
    await page.goto('/')
    const diary = page.getByRole('region', { name: '다시 오면 볼 것' })
    await diary.getByRole('button', { name: '안 갔어요' }).click()
    await expect(diary).not.toContainText('다녀왔나요?')
    await page.reload()
    await expect(diary).toContainText('20곳 중 0곳')
    await expect(diary).not.toContainText('다녀왔나요?')
  })
})

test('다시 오면 지난번에 둔 동네로 바로 간다', async ({ page }) => {
  await page.goto('/busan/coffee')
  await page.locator('[data-go=start]').click()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
  await page.getByRole('button', { name: '판 접기' }).click()
  await page.getByRole('button', { name: '접는다' }).click()
  await page.goto('/')
  const back = page.getByRole('link', { name: '지난번에 둔 부산 커피판으로 가기' })
  await expect(back).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: '주사위 굴리기' })).toBeInViewport({ ratio: 1 })
  await back.click()
  await expect(page).toHaveURL('/busan/coffee')
  await expect(page.getByRole('link', { name: /지난번에 둔/ }), '그 동네에서는 묻지 않는다').toHaveCount(0)
})

test('오늘의 판은 날마다 0시에 바뀌고, 같은 날이면 다시 열어도 같다', async ({ page }) => {
  const signs = async () => (await page.locator('[data-cell]').allInnerTexts()).join('|')
  await page.clock.install({ time: new Date('2026-12-28T23:59:30+09:00') })
  await page.goto('/seoul-mapo')
  await expect(page.getByText('오늘의 밥판 · 12월 28일')).toBeVisible()
  const monday = await signs()
  await page.reload()
  await expect(page.getByText('오늘의 밥판 · 12월 28일')).toBeVisible()
  expect(await signs()).toBe(monday)
  await page.clock.fastForward(60_000)
  await expect(page.getByText('오늘의 밥판 · 12월 29일'), '열어 둔 채 자정을 넘겨도 바뀐다').toBeVisible()
  expect(await signs()).not.toBe(monday)
})

test('역 이름으로 동네를 찾고, 없는 곳이면 없다고 알린다', async ({ page }) => {
  await page.goto('/')
  const box = page.getByRole('searchbox', { name: '동네나 역 이름으로 찾기' })
  const answer = page.locator('search').getByRole('status')
  await box.fill('독도')
  await expect(answer).toContainText('‘독도’가 든 판은 아직 없습니다')
  await box.fill('홍대')
  await answer.getByRole('link', { name: /마포/ }).click()
  await expect(page).toHaveURL('/seoul-mapo')
})
