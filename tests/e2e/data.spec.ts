import { expect, test, type Page } from '@playwright/test'

const API = '**/api/board/**'
const canStart = async (page: Page) => {
  await page.locator('[data-go=start]').click()
  await expect(page.locator('[data-phase=play]')).toBeVisible()
}

/** 저장해 둔 마포 밥판. 서버가 까닭을 알려 주는 답으로 바꿔 쓴다. */
const saved = async (page: Page) => (await (await page.request.get('/api/board/seoul-mapo')).json()) as Record<string, unknown>
const notice = (page: Page) => page.locator('form').getByRole('status')

test('GenRank.com에 닿지 않으면 알리고, 저장해 둔 판으로 논다', async ({ page }) => {
  await page.route(API, (r) => r.abort())
  await page.goto('/')
  await expect(notice(page)).toContainText('GenRank.com에 연결하지 못했습니다')
  await expect(notice(page)).toContainText('저장해 둔 판을 깔았습니다')
  await expect(page.getByText('저장해 둔 판입니다')).toBeVisible()
  await canStart(page)
})

test('서버가 오류를 돌려줘도 알리고, 다시 확인을 누르면 새로 받는다', async ({ page }) => {
  const reply = await saved(page)
  let broken = true
  await page.route(API, (r) => (broken ? r.fulfill({ status: 500, body: 'x' }) : r.fulfill({ json: { ...reply, live: true, why: null } })))
  await page.goto('/seoul-mapo')
  await expect(notice(page)).toContainText('GenRank.com에 연결하지 못했습니다')
  broken = false
  await notice(page).getByRole('button', { name: '다시 확인' }).click()
  await expect(notice(page)).toBeEmpty()
  await expect(page.getByText('가장 최근 측정입니다')).toBeVisible()
  await canStart(page)
})

test('답이 늦으면 기다리지 말라고 알리고, 끝내 오지 않으면 저장해 둔 판이라고 알린다', async ({ page }) => {
  await page.route(API, () => {})
  await page.goto('/')
  await expect(page.getByText('새 측정이 나왔는지 확인하는 중')).toBeVisible()
  await expect(notice(page)).toContainText('GenRank.com 답이 늦습니다')
  await expect(notice(page)).toContainText('기다렸지만 답이 오지 않았습니다', { timeout: 15_000 })
  await canStart(page)
})

for (const [why, words, again] of [
  ['limit', 'GenRank.com에 물어볼 수 있는 횟수가 찼습니다', false],
  ['early', '이번 주 답이 아직 덜 모였습니다', true],
  ['few', '이번 주 답에는 마포 가게가 열두 곳이 안 됩니다', false],
] as const)
  test(`서버가 알려 준 까닭을 화면에 적는다: ${why}`, async ({ page }) => {
    const reply = await saved(page)
    await page.route(API, (r) => r.fulfill({ json: { ...reply, live: false, why } }))
    await page.goto('/seoul-mapo')
    await expect(notice(page)).toContainText(words)
    await expect(notice(page).getByRole('button', { name: '다시 확인' })).toHaveCount(again ? 1 : 0)
    await canStart(page)
  })

test('두는 도중에 인터넷이 끊기면 알리고, 이어지면 알림을 거둔다', async ({ page, context }) => {
  const reply = await saved(page)
  await page.route(API, (r) => r.fulfill({ json: { ...reply, live: true, why: null } }))
  await page.goto('/seoul-mapo')
  await expect(page.getByText('가장 최근 측정입니다')).toBeVisible()
  await canStart(page)
  await context.setOffline(true)
  await expect(page.getByText('인터넷이 끊겼습니다')).toBeVisible()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
  await context.setOffline(false)
  await expect(page.getByText('인터넷이 끊겼습니다')).toBeHidden()
})

test('화면을 그리다 멈추면 까닭과 다시 펴는 단추를 보여 준다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  await page.evaluate(() =>
    localStorage.setItem(
      'meokja-pan:1:game',
      JSON.stringify({ region: 'seoul-mapo', nick: '마포', menu: 'bap', week: '2026-12-27', deal: 1, at: Date.now(), game: {} }),
    ),
  )
  await page.reload()
  await expect(page.getByRole('alert').filter({ hasText: '판을 펴다가 멈췄습니다' })).toBeVisible()
  await page.evaluate(() => localStorage.removeItem('meokja-pan:1:game'))
  await page.getByRole('button', { name: '다시 펴기' }).click()
  await expect(page.locator('[data-go=start]')).toBeVisible()
})

test('새 측정이 나왔으면 새 가게로 판을 바꾼다', async ({ page, request }) => {
  const now = (await (await request.get('/api/board/seoul-mapo')).json()) as { week: string; shops: { sign: string }[]; live: boolean }
  expect(now.live, 'API 키가 없으면 저장해 둔 판이다').toBe(false)
  const shops = now.shops.map((s, i) => ({ ...s, sign: `새집${i + 1}` }))
  await page.route(API, (r) => r.fulfill({ json: { week: '2099-01-04', shops, live: true, why: null } }))
  await page.goto('/')
  await expect(page.getByText('가장 최근 측정입니다')).toBeVisible()
  await expect(page.getByText('2099년 1월 4일 측정').first()).toBeVisible()
  await expect(page.locator('[data-cell]').filter({ hasText: '새집' })).toHaveCount(12)
})

test('같은 주면 보고 있던 판을 바꾸지 않는다', async ({ page, request }) => {
  const now = (await (await request.get('/api/board/seoul-mapo')).json()) as { week: string; shops: { sign: string }[] }
  await page.route(API, (r) => r.fulfill({ json: { ...now, shops: now.shops.map((s) => ({ ...s, sign: '딴집' })), live: true } }))
  await page.goto('/')
  await expect(page.getByText('가장 최근 측정입니다')).toBeVisible()
  await expect(page.locator('[data-cell]').filter({ hasText: '딴집' })).toHaveCount(0)
})

test('없는 동네는 404로 알리고 다른 동네로 잇는다', async ({ page, request }) => {
  expect((await request.get('/api/board/nowhere')).status()).toBe(404)
  const res = await page.goto('/nowhere')
  expect(res!.status()).toBe(404)
  await page.getByRole('link', { name: '부산', exact: true }).click()
  await expect(page).toHaveURL('/busan')
  await expect(page.locator('[data-go=start]')).toBeVisible()
})

test('동네와 차림을 바꾼다', async ({ page }) => {
  await page.goto('/')
  await page.getByLabel('동네 고르기').first().selectOption('jeonju')
  await expect(page).toHaveURL('/jeonju')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('전주 맛집')
  await page.getByRole('link', { name: '커피', exact: true }).click()
  await expect(page).toHaveURL('/jeonju/coffee')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('전주 카페')
})
