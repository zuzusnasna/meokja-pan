import { expect, test, type Page } from '@playwright/test'

/** 화면은 먼저 보이고 스크립트는 붙잡혀 있는 느린 휴대폰. 돌려주는 함수를 부르면 스크립트가 켜진다. */
async function slowPhone(page: Page, path: string) {
  let release = () => {}
  const held = new Promise<void>((ok) => (release = ok))
  await page.route('**/_next/static/**/*.js*', async (route) => {
    await held
    await route.continue()
  })
  await page.goto(path, { waitUntil: 'commit' })
  await expect(page.getByRole('button', { name: '판 벌이기' })).toBeVisible()
  return release
}

test('스크립트가 켜지기 전에 고른 인원과 적은 이름이 그대로 남는다', async ({ page }) => {
  const wake = await slowPhone(page, '/seoul-mapo')
  await page.getByText('둘', { exact: true }).click()
  await page.getByLabel('1번째 사람 이름').fill('민수')
  wake()
  await page.getByLabel('2번째 사람 이름').fill('지영')
  await expect(page.getByLabel('1번째 사람 이름')).toHaveValue('민수')
  await expect(page.getByRole('radio', { name: '둘' })).toBeChecked()
})

test('스크립트가 켜지기 전에 누른 판 벌이기도 고른 인원으로 시작한다', async ({ page }) => {
  const wake = await slowPhone(page, '/seoul-mapo')
  await page.getByText('둘', { exact: true }).click()
  await page.getByLabel('1번째 사람 이름').fill('민수')
  await page.getByRole('button', { name: '판 벌이기' }).click()
  wake()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
  // 앉는 순서는 섞는다. 두 사람과 AI 둘이 앉았는지만 본다
  const seats = page.locator('[data-phase] ol > li b')
  await expect(seats).toHaveCount(4)
  expect(await seats.allInnerTexts()).toEqual(expect.arrayContaining(['민수', '뚝배기']))
})

test('스크립트가 켜지기 전에 고른 동네로 간다', async ({ page }) => {
  const wake = await slowPhone(page, '/seoul-mapo')
  await page.getByRole('combobox', { name: '동네 고르기' }).selectOption('busan')
  wake()
  await expect(page).toHaveURL(/\/busan$/)
  await expect(page.getByRole('region', { name: '부산 먹자판' })).toBeVisible()
})

test('동네를 바꿔도 고른 인원과 적은 이름이 남는다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  await page.getByText('둘', { exact: true }).click()
  await page.getByLabel('2번째 사람 이름').fill('지영')
  await page.getByRole('combobox', { name: '동네 고르기' }).selectOption('busan')
  await expect(page.getByRole('region', { name: '부산 먹자판' })).toBeVisible()
  await expect(page.getByLabel('2번째 사람 이름')).toHaveValue('지영')
})
