import { expect, test, type Page } from '@playwright/test'
import { hurdles } from './axe'
import { hurry, playUntil, slowPhone } from './player'

/** 처음 온 사람으로 시작한다. */
test.use({ storageState: { cookies: [], origins: [] } })

const guide = (page: Page) => page.getByRole('dialog', { name: '한 판에 두 가지가 정해집니다' })
const close = (page: Page) => guide(page).getByRole('button', { name: '알겠어요' }).click()

test('처음 오면 놀이 설명서가 먼저 열리고, 닫으면 다시 나오지 않는다', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => m.type() === 'error' && !m.text().includes('404') && errors.push(m.text()))
  await page.goto('/')
  await expect(guide(page)).toBeVisible()
  await expect(guide(page).getByRole('listitem')).toHaveCount(4)
  await expect(guide(page).getByRole('button', { name: '알겠어요' }), '스크롤하지 않아도 닫을 수 있다').toBeInViewport({ ratio: 1 })
  expect(await hurdles(page)).toEqual([])
  await close(page)
  await expect(guide(page)).toBeHidden()
  await page.getByText('둘', { exact: true }).click()
  await expect(page.getByLabel('2번째 사람 이름')).toBeVisible()

  await page.reload()
  await page.getByText('셋', { exact: true }).click()
  await expect(page.getByLabel('3번째 사람 이름')).toBeVisible()
  await expect(guide(page)).toBeHidden()
  expect(errors).toEqual([])
})

test('스크립트가 켜지기 전에도 설명서를 읽고 닫는다', async ({ page }) => {
  const wake = await slowPhone(page, '/seoul-mapo')
  await expect(guide(page)).toBeVisible()
  await close(page)
  await expect(guide(page)).toBeHidden()
  await page.getByText('둘', { exact: true }).click()
  wake()
  await expect(page.getByLabel('2번째 사람 이름')).toBeVisible()
  await expect(guide(page)).toBeHidden()
})

test('노는 법을 누르면 언제든 다시 열린다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  await close(page)
  await page.getByRole('button', { name: '노는 법' }).click()
  await expect(guide(page)).toBeVisible()
  await page.mouse.click(8, 8)
  await expect(guide(page), '바깥을 누르면 닫힌다').toBeHidden()

  await page.getByRole('button', { name: '판 벌이기' }).click()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
  await page.getByRole('button', { name: '노는 법' }).click()
  await expect(guide(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guide(page)).toBeHidden()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
})

test('다른 쪽을 먼저 보고 건너와도 처음이면 열린다', async ({ page }) => {
  await page.goto('/news')
  await page.getByRole('link', { name: '판 벌이러 가기' }).click()
  await expect(guide(page)).toBeVisible()
})

test('두던 판이 있으면 저절로 열리지 않는다', async ({ page }) => {
  await hurry(page)
  await page.goto('/seoul-mapo')
  await close(page)
  await page.getByRole('button', { name: '판 벌이기' }).click()
  await playUntil(page, 'text=2/8라운드')
  await page.evaluate(() => localStorage.removeItem('meokja-pan:1:guide'))
  await page.reload()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
  await expect(guide(page)).toBeHidden()
})
