import { expect, test } from '@playwright/test'
import { fixDice, playUntil, savedGame } from './player'

test('둘이서 한 판을 끝까지 두고 각서에 지장을 찍는다', async ({ page }) => {
  await fixDice(page, 7)
  await page.goto('/')
  await page.getByText('둘', { exact: true }).click()
  await page.getByLabel('1번째 사람 이름').fill('민수')
  await page.getByLabel('2번째 사람 이름').fill('지영')
  await page.getByRole('button', { name: '판 벌이기' }).click()
  await playUntil(page, '[data-go=pick]')

  const result = page.getByRole('dialog', { name: '결과' })
  await expect(result.getByRole('heading', { level: 2 })).toContainText('1등')
  await expect(result.locator('ol > li')).toHaveCount(4)
  const pick = page.locator('[data-go=pick]').first()
  const shop = (await pick.getAttribute('aria-label'))!.replace(' 고르기', '')
  await pick.click()

  await expect(result.locator('article')).toContainText(shop)
  await expect(result.locator('article')).toContainText(/민수|지영/)
  const thumb = page.locator('[data-go=thumb]')
  await thumb.click()
  await expect(thumb, '짧게 누르면 찍히지 않는다').toBeVisible()
  await thumb.click({ delay: 900 })
  await expect(page.getByRole('link', { name: '네이버 지도로 가기' })).toHaveAttribute('href', /^https:\/\/map\.naver\.com\/p\/search\//)
  await expect(page.getByRole('link', { name: '카카오맵' })).toHaveAttribute('href', /^https:\/\/map\.kakao\.com\/link\/search\//)
  await expect(page.getByRole('heading', { name: '쏜 기록장' })).toBeVisible()
  expect(await savedGame(page), '끝난 판은 다시 열리지 않는다').toBeNull()

  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '각서 보내기' }).click()])
  expect(file.suggestedFilename()).toMatch(/^먹자판-각서-.+\.png$/)

  await page.getByRole('button', { name: '한 판 더' }).click()
  await expect(page.getByLabel('1번째 사람 이름')).toHaveValue('민수')
})

test('새로고침해도 두던 판이 그대로다', async ({ page }) => {
  await fixDice(page, 3)
  await page.goto('/seoul-seongdong')
  await page.locator('[data-go=start]').click()
  await playUntil(page, 'text=2/8라운드')
  await playUntil(page, '[data-go=roll]')
  const before = await savedGame(page)
  await page.reload()
  await expect(page.locator('[data-go=roll]')).toBeVisible()
  expect(await savedGame(page)).toEqual(before)
  await expect(page.getByText(`${before!.game.round}/8라운드`)).toBeVisible()
})

test('버튼을 두 번 빨리 눌러도 주사위는 한 번만 구른다', async ({ page }) => {
  await fixDice(page, 5)
  const roll = async (times: 1 | 2) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.clear())
    await page.reload()
    await page.locator('[data-go=start]').click()
    await page.locator('[data-go=roll]').click({ clickCount: times })
    await expect(page.locator('[data-go]:visible').first()).toBeVisible({ timeout: 20_000 })
    return page.locator('[data-phase]').innerText()
  }
  const once = await roll(1)
  expect(await roll(2)).toBe(once)
})

test('판을 접으면 처음으로 돌아가고 남은 판이 없다', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-go=start]').click()
  await page.getByRole('button', { name: '판 접기' }).click()
  await page.getByRole('button', { name: '계속 둔다' }).click()
  await expect(page.locator('[data-phase=play]')).toBeVisible()
  await page.getByRole('button', { name: '판 접기' }).click()
  await page.getByRole('button', { name: '접는다' }).click()
  await expect(page.locator('[data-phase=setup]')).toBeVisible()
  expect(await savedGame(page)).toBeNull()
})

test('땅문서에서 근거로 가는 링크를 연다', async ({ page }) => {
  await page.goto('/')
  const cell = page
    .locator('[data-cell]')
    .filter({ hasText: /[0-9]만/ })
    .last()
  await cell.click()
  const deed = page.getByRole('dialog')
  await expect(deed.getByRole('link', { name: 'GenRank.com에서 이 가게 보기' })).toHaveAttribute('href', /^https:\/\/www\.genrank\.com\/ko-kr\/e\//)
  await page.keyboard.press('Escape')
  await expect(deed).toBeHidden()
})

test('자판만으로 판을 벌이고 주사위를 굴린다', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-go=start]').focus()
  await page.keyboard.press('Enter')
  await page.locator('[data-go=roll]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-go=roll]')).toBeHidden()
})
