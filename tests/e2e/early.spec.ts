import { expect, test } from '@playwright/test'
import { askButton, can, slowPhone } from './player'

test('스크립트가 켜지기 전에 고른 인원과 적은 이름이 그대로 남는다', async ({ page }) => {
  const wake = await slowPhone(page, '/seoul-mapo')
  await page.getByText('둘', { exact: true }).click()
  await page.getByLabel('1번째 사람 이름').fill('민수')
  wake()
  await page.getByLabel('2번째 사람 이름').fill('지영')
  await expect(page.getByLabel('1번째 사람 이름')).toHaveValue('민수')
  await expect(page.getByRole('radio', { name: '둘' })).toBeChecked()
})

test('스크립트가 켜지기 전에 물어도 고른 AI와 인원으로 시작한다', async ({ page }) => {
  const wake = await slowPhone(page, '/seoul-mapo')
  await can(page, '클로드').click()
  await page.getByText('둘', { exact: true }).click()
  await page.getByLabel('1번째 사람 이름').fill('민수')
  await askButton(page).click()
  wake()
  await expect(page.getByText('클로드의 답', { exact: true })).toBeVisible()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
  // 앉는 순서는 섞는다. 두 사람과 AI 둘이 앉았는지만 본다
  const seats = page.getByRole('list', { name: '참가자와 남은 돈' }).locator('b')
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

test('스크립트가 켜지기 전에 찍은 내일 쏠 AI도 남는다', async ({ page }) => {
  const wake = await slowPhone(page, '/seoul-mapo')
  const gpt = page.getByRole('group', { name: '내일은 누가 쏠까요?' }).getByRole('button', { name: 'GPT' })
  await gpt.click()
  wake()
  await expect(gpt).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText(/^내일 쏠 AI로 GPT를 찍었습니다/)).toBeVisible()
})

test('며칠 전에 만든 쪽에서 스크립트가 켜지기 전에 찍어도 누른 날의 내일로 적는다', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-05T12:00:00+09:00') })
  const wake = await slowPhone(page, '/seoul-mapo')
  const gpt = page.getByRole('group', { name: '내일은 누가 쏠까요?' }).getByRole('button', { name: 'GPT' })
  await gpt.click()
  wake()
  await expect(gpt).toHaveAttribute('aria-pressed', 'true')
})

test('스크립트가 켜지기 전에 누른 한 판 다시 보기도 이어진다', async ({ page }) => {
  const wake = await slowPhone(page, '/seoul-mapo')
  await page.getByRole('button', { name: '한 판 다시 보기' }).click()
  wake()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
})
