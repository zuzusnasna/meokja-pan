import { expect, test, type Page } from '@playwright/test'
import { hurdles } from './axe'
import { hurry, playUntil } from './player'

/** 처음 온 사람으로 시작한다. */
test.use({ storageState: { cookies: [], origins: [] } })

const guide = (page: Page) => page.getByRole('dialog', { name: '한 판에 두 가지가 정해집니다' })
const steps = (page: Page) => page.getByRole('region', { name: '한 판의 흐름' })

test('처음 와도 아무것도 판을 가리지 않고, 한 번 누르면 주사위가 구른다', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const roll = page.getByRole('button', { name: '주사위 굴리기' })
  await expect(roll, '스크롤하지 않아도 누를 수 있다').toBeInViewport({ ratio: 1 })
  await roll.click()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
  await expect(page.locator('[data-piece="0"]')).not.toHaveAttribute('data-at', '0')
  expect(errors).toEqual([])
})

test('처음 온 사람에게는 한 판의 흐름을 그림 세 장으로 보여 준다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  await expect(steps(page).getByRole('listitem')).toHaveText([/굴려서 간다/, /빈 가게를 산다/, /꼴찌가 쏜다/])
})

test('노는 법을 누르면 설명서가 열리고, 바깥을 누르거나 Esc를 누르면 닫힌다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  await steps(page).getByRole('button', { name: '노는 법 자세히' }).click()
  await expect(guide(page).getByRole('listitem')).toHaveCount(4)
  await expect(guide(page).getByRole('button', { name: '알겠어요' }), '스크롤하지 않아도 닫을 수 있다').toBeInViewport({ ratio: 1 })
  expect(await hurdles(page)).toEqual([])
  await page.mouse.click(8, 8)
  await expect(guide(page)).toBeHidden()

  await page.getByRole('button', { name: '주사위 굴리기' }).click()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
  await page.getByRole('button', { name: '노는 법' }).click()
  await expect(guide(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guide(page)).toBeHidden()
  await expect(page.locator('[data-phase]'), '두던 판은 그대로다').toHaveAttribute('data-phase', 'play')
})

test('한 판을 끝까지 두고 나면 휴대폰에서는 흐름 그림을 접어 둔다', async ({ page, isMobile }) => {
  test.skip(!isMobile, '컴퓨터에서는 판 아래 빈자리에 늘 보인다')
  test.slow()
  await hurry(page)
  await page.goto('/seoul-mapo')
  await page.getByRole('button', { name: '주사위 굴리기' }).click()
  await playUntil(page, '[data-go=pick], [data-go=thumb], [data-go=again]')
  await page.goto('/seoul-mapo')
  await page.evaluate(() => localStorage.removeItem('meokja-pan:1:game'))
  await page.reload()
  await expect(page.getByRole('button', { name: '노는 법' })).toBeVisible()
  await expect(steps(page)).toBeHidden()
})
