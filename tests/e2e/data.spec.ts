import { expect, test, type Page } from '@playwright/test'

const API = '**/api/board/**'
const canStart = async (page: Page) => {
  await page.locator('[data-go=start]').click()
  await expect(page.locator('[data-phase=play]')).toBeVisible()
}

test('GenRank.com에 닿지 않아도 저장해 둔 판으로 논다', async ({ page }) => {
  await page.route(API, (r) => r.abort())
  await page.goto('/')
  await expect(page.getByText('지금은 GenRank.com에서 확인하지 못해 저장해 둔 판입니다')).toBeVisible()
  await canStart(page)
})

test('서버가 오류를 돌려줘도 저장해 둔 판으로 논다', async ({ page }) => {
  await page.route(API, (r) => r.fulfill({ status: 500, body: 'x' }))
  await page.goto('/busan')
  await expect(page.getByText('지금은 GenRank.com에서 확인하지 못해 저장해 둔 판입니다')).toBeVisible()
  await canStart(page)
})

test('확인이 늦어도 기다리지 않고 시작한다', async ({ page }) => {
  await page.route(API, () => {})
  await page.goto('/')
  await expect(page.getByText('새 측정이 나왔는지 확인하는 중')).toBeVisible()
  await canStart(page)
})

test('새 측정이 나왔으면 새 가게로 판을 바꾼다', async ({ page, request }) => {
  const now = (await (await request.get('/api/board/seoul-mapo')).json()) as { week: string; shops: { sign: string }[]; live: boolean }
  expect(now.live, 'API 키가 없으면 저장해 둔 판이다').toBe(false)
  const shops = now.shops.map((s, i) => ({ ...s, sign: `새집${i + 1}` }))
  await page.route(API, (r) => r.fulfill({ json: { week: '2099-01-04', shops, live: true } }))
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
