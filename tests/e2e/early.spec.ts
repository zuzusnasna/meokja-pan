import { expect, test } from '@playwright/test'
import { slowPhone } from './player'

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
