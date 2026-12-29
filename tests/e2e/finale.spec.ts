import { expect, test } from '@playwright/test'
import { hurdles } from './axe'
import { finishedGame } from './player'

test.beforeEach(async ({ page }) => {
  await page.addInitScript((game) => localStorage.setItem('meokja-pan:1:game', game), JSON.stringify(finishedGame()))
})

test('각서 글꼴은 1등이 고르는 동안 미리 받는다', async ({ page }) => {
  const font = page.waitForRequest(/song-myung/, { timeout: 5000 })
  await page.goto('/seoul-mapo')
  await expect(page.locator('[data-go=pick]').first()).toBeVisible()
  await font
})

test('결과와 각서에서도 글씨가 읽히고 단추마다 이름이 있다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  await expect(page.locator('[data-go=pick]').first()).toBeVisible()
  expect(await hurdles(page), '결과').toEqual([])
  await page.locator('[data-go=pick]').first().click()
  await page.locator('[data-go=thumb]').click({ delay: 900 })
  await expect(page.getByRole('link', { name: '네이버 지도로 길 찾기' })).toBeVisible()
  expect(await hurdles(page), '각서').toEqual([])
})

test('누르는 사이에 글꼴이 늦게 와서 자리가 밀려도 지장이 찍힌다', async ({ page }) => {
  let arrive = () => {}
  const held = new Promise<void>((ok) => (arrive = ok))
  await page.route(/song-myung/, async (route) => {
    await held
    await route.continue()
  })
  // 붙잡아 둔 글꼴을 기다리느라 쪽을 여는 일이 끝나지 않으므로, 글이 오면 바로 이어 간다
  await page.goto('/seoul-mapo', { waitUntil: 'domcontentloaded' })
  await page.locator('[data-go=pick]').first().click()
  await page.locator('[data-go=thumb]').hover()
  await page.mouse.down()
  arrive()
  await expect(page.getByRole('link', { name: '네이버 지도로 길 찾기' })).toBeVisible()
  await page.mouse.up()
})
