import { expect, test, type Page } from '@playwright/test'
import { askButton } from './player'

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
  await expect(page.locator('#streets')).toContainText('마포 발도장 20곳 중 1곳')
  await page.locator('#streets').getByRole('button', { name: '마포옥, 다녀왔어요' }).click()
  await expect(page.locator('#streets')).toContainText('마포 발도장 20곳 중 0곳')
  expect(await visits(page)).toEqual([])
})

test.describe('각서를 쓰고 다시 오면', () => {
  test.beforeEach(({ page }) =>
    page.addInitScript(() => {
      if (localStorage.getItem('meokja-pan:1:treats')) return
      const treat = {
        at: Date.now() - 60_000,
        region: 'seoul-mapo',
        nick: '마포',
        shop: '마포옥',
        slug: '마포옥-seoul-mapo',
        winner: '민수',
        payer: '지영',
      }
      localStorage.setItem('meokja-pan:1:treats', JSON.stringify([treat]))
      localStorage.setItem('meokja-pan:1:names', JSON.stringify(['민수', '지영', '', '']))
      localStorage.setItem('meokja-pan:1:count', '2')
    }),
  )
  const owed = (page: Page) => page.getByRole('region', { name: '아직 안 쏜 밥' })

  test('쏠 밥이 맨 위에 붙어 있고, 쐈다고 찍으면 떨어지고 발도장이 남는다', async ({ page }) => {
    await page.goto('/')
    await expect(owed(page)).toContainText('지영이 마포옥에서 쏩니다')
    await expect(owed(page)).toBeInViewport({ ratio: 1 })
    await expect(askButton(page)).toBeInViewport({ ratio: 1 })
    await expect(owed(page).getByRole('link', { name: '길 찾기' })).toHaveAttribute('href', /^https:\/\/map\.naver\.com\/p\/search\//)
    await owed(page).getByRole('button', { name: '쐈어요' }).click()
    await expect(owed(page)).toHaveCount(0)
    await expect(page.locator('#streets')).toContainText('마포 발도장 20곳 중 1곳')
    await page.reload()
    await expect(page.locator('#streets')).toContainText('마포 발도장 20곳 중 1곳')
    await expect(owed(page)).toHaveCount(0)
  })

  test('지난번에 쏜 사람이 다음 판에서 맨 먼저 묻는다', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('#start')).toContainText('지난번에 쏜 지영이 맨 먼저 묻습니다')
    await expect(page.locator('#start')).toContainText('이번 달에는 지영이 1번 걸렸습니다')
    await askButton(page).click()
    await expect(page.getByRole('list', { name: '참가자와 남은 돈' }).getByRole('listitem').first()).toContainText('지영')
  })

  test('안 갔다고 하면 발도장 없이 넘어간다', async ({ page }) => {
    await page.goto('/')
    await owed(page).getByRole('button', { name: '안 갔어요' }).click()
    await expect(owed(page)).toHaveCount(0)
    await page.reload()
    await expect(page.locator('#streets')).toContainText('마포 발도장 20곳 중 0곳')
    await expect(owed(page)).toHaveCount(0)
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
  await expect(askButton(page)).toBeInViewport({ ratio: 1 })
  await back.click()
  await expect(page).toHaveURL('/busan/coffee')
  await expect(page.getByRole('link', { name: /지난번에 둔/ }), '그 동네에서는 묻지 않는다').toHaveCount(0)
})

test('오늘의 판은 날마다 0시에 바뀌고, 같은 날이면 다시 열어도 같다', async ({ page }) => {
  const signs = async () => (await page.locator('[data-cell]').allInnerTexts()).join('|')
  await page.clock.install({ time: new Date('2026-12-28T23:59:30+09:00') })
  await page.goto('/seoul-mapo')
  // 그날의 AI 대국 각서에 적힌 날짜로, 오늘 판으로 다 바뀌었는지 안다
  const pledge = page.getByRole('region', { name: /^오늘의 AI 대국/ }).getByRole('article')
  await expect(pledge).toContainText('2026년 12월 28일')
  const monday = await signs()
  await page.reload()
  await expect(pledge).toContainText('2026년 12월 28일')
  expect(await signs()).toBe(monday)
  await page.clock.fastForward(60_000)
  await expect(pledge, '열어 둔 채 자정을 넘겨도 바뀐다').toContainText('2026년 12월 29일')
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
