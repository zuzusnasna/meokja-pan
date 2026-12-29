import { expect, test, type Page } from '@playwright/test'
import { finishedGame, hurry, savedGame } from './player'

const part = (page: Page) => page.getByRole('region', { name: /^오늘의 AI 대국/ })
const week = (page: Page) => page.getByRole('region', { name: '이번 주 쏜 AI' })
/** 제목에서 쏘는 AI의 이름을 꺼낸다 */
const payerOf = async (page: Page) => (await part(page).getByRole('heading', { level: 2 }).innerText()).match(/대국,\s(.+?)[이가] 쏩니다/)![1]!

test('판 아래에 이번 주에 쏜 AI가 날마다 한 칸씩 차 있고, 오늘 칸은 대국 결과와 같다', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-12-31T12:00:00+09:00') })
  await page.goto('/')
  await expect(week(page).getByRole('listitem')).toHaveCount(7)
  await expect(part(page).getByRole('article'), '오늘 판으로 바뀌었다').toContainText('2026년 12월 31일')
  await expect(week(page).locator('[data-day=오늘]')).toContainText(await payerOf(page))
  await expect(
    week(page)
      .locator('li')
      .filter({ has: page.locator('img') }),
    '월요일부터 오늘까지 넷이 찼다',
  ).toHaveCount(4)
  await expect(week(page).locator('[data-day=내일]')).toContainText('?')
})

test('스크립트가 꺼져 있어도 누가 1등이고 누가 쏘는지, 어느 집으로 가는지 읽는다', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false })
  const page = await context.newPage()
  await page.goto('/busan')
  const ranks = part(page).getByRole('list', { name: '1등부터 꼴찌까지의 재산' }).getByRole('listitem')
  await expect(ranks).toHaveCount(6)
  const payer = await payerOf(page)
  const pledge = part(page).getByRole('article', { name: `${payer}의 각서` })
  await expect(pledge).toContainText('밥값을 모두 낼 것을 약속합니다')
  await expect(pledge.getByRole('link'), '갈 집에는 근거로 가는 길이 있다').toHaveAttribute('href', /^\/busan\/.+/)
  await expect(pledge.getByRole('img', { name: `${payer}의 깡통 뚜껑 도장` })).toBeVisible()
  expect(await part(page).getByRole('list', { name: '승부가 갈린 장면' }).getByRole('listitem').count()).toBeGreaterThan(1)
  await context.close()
})

test('대국을 처음부터 다시 보고 나면 알려 준 결과와 같고, 바로 이어서 둘 수 있다', async ({ page }) => {
  await hurry(page)
  await page.goto('/')
  const payer = await payerOf(page)
  await part(page).getByRole('button', { name: '한 판 다시 보기' }).click()
  const table = page.locator('[data-phase]')
  await expect(table).toHaveAttribute('data-phase', 'play')
  await expect(page.getByRole('list', { name: '참가자와 남은 돈' }).getByRole('listitem')).toHaveCount(6)
  await expect(page.locator('[data-piece]')).toHaveCount(6)
  await page.getByRole('button', { name: '결과 바로 보기' }).click()
  await expect(table).toHaveAttribute('data-phase', 'over')
  await expect(page.getByText(`${payer}`, { exact: false }).filter({ hasText: '쏩니다' }).first()).toBeVisible()
  await expect(page.getByRole('dialog'), '사람이 두는 판의 결말은 뜨지 않는다').toHaveCount(0)
  expect(await savedGame(page), '다시 본 대국은 두던 판으로 남지 않는다').toBeNull()
  await page.getByRole('button', { name: '나도 한 판' }).click()
  await expect(page.getByRole('list', { name: '참가자와 남은 돈' }).getByRole('listitem')).toHaveCount(4)
  await expect(page.getByText('1/8라운드')).toBeVisible()
})

test('대국을 끝까지 틀어 두어도 같은 결과로 끝난다', async ({ page }) => {
  test.slow()
  await hurry(page)
  await page.goto('/seoul-mapo?watch')
  await expect(page.locator('[data-phase]'), '주소로도 바로 튼다').toHaveAttribute('data-phase', 'play')
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'over', { timeout: 60_000 })
  await page.getByRole('button', { name: '각서 보기' }).click()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'setup')
  await expect(part(page).getByRole('article')).toBeInViewport()
  await expect(page).toHaveURL(/\/seoul-mapo$/)
})

test('대국을 다시 봐도 두던 판은 지워지지 않는다', async ({ page }) => {
  const kept = { ...finishedGame(), region: 'busan', nick: '부산' }
  await page.addInitScript((game) => localStorage.setItem('meokja-pan:1:game', game), JSON.stringify(kept))
  await page.goto('/seoul-mapo')
  await part(page).getByRole('button', { name: '한 판 다시 보기' }).click()
  await page.getByRole('button', { name: '결과 바로 보기' }).click()
  await page.getByRole('button', { name: '판 접기' }).click()
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'setup')
  expect((await savedGame(page))?.region).toBe('busan')
})

test('내일 쏠 AI를 찍어 두면 다음 날 맞았는지 알려 주고 맞힌 횟수를 센다', async ({ page }) => {
  await page.clock.install({ time: new Date('2027-01-05T12:00:00+09:00') })
  await page.goto('/seoul-mapo')
  // 쪽은 다른 날에 만들었다. 오늘 판으로 바뀌는 동안에는 단추가 움직이므로 다 바뀐 다음에 누른다
  await expect(part(page).getByRole('article')).toContainText('2027년 1월 5일')
  const pick = week(page).getByRole('group', { name: '내일은 누가 쏠까요?' })
  await expect(pick.getByRole('button')).toHaveCount(6)
  await pick.getByRole('button', { name: 'GPT' }).click()
  await expect(pick.getByRole('button', { name: 'GPT' })).toHaveAttribute('aria-pressed', 'true')
  await expect(week(page).getByText(/^내일 쏠 AI로 GPT를 찍었습니다/)).toBeVisible()
  await expect(week(page).locator('[data-day=내일]'), '찍은 AI가 내일 칸에 선다').toContainText('GPT')

  await page.clock.setFixedTime(new Date('2027-01-06T09:00:00+09:00'))
  await page.goto('/seoul-mapo')
  await expect(part(page).getByRole('article'), '오늘 판으로 바뀌었다').toContainText('2027년 1월 6일')
  const payer = await payerOf(page)
  await expect(week(page).getByText(payer === 'GPT' ? /맞혔습니다!/ : /빗나갔습니다/)).toBeVisible()
  await expect(page.getByRole('link', { name: new RegExp(`오늘은 ${payer}[이가] 쏩니다`) }), '맨 위에서도 알려 준다').toBeInViewport({ ratio: 1 })
  await expect(week(page).getByText(payer === 'GPT' ? '1번 찍어 1번 맞혔습니다' : '1번 찍어 0번 맞혔습니다')).toBeVisible()
  await expect(pick.getByRole('button', { name: 'GPT' }), '새 날에는 새로 찍는다').toHaveAttribute('aria-pressed', 'false')
})

test('기보 쪽에서 차례마다 어느 집을 대서 무엇을 했는지 읽고, 재산이 어떻게 오르내렸는지 본다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  const payer = await payerOf(page)
  await part(page).getByRole('link', { name: '기보 보기' }).click()
  await expect(page).toHaveURL('/seoul-mapo/match')
  await expect(page.getByRole('heading', { level: 1 })).toContainText(payer)
  await expect(page.getByRole('heading', { name: /^\d라운드$/ })).toHaveCount(8)
  await expect(page.getByRole('img', { name: /라운드마다의 재산/ })).toBeVisible()
  await page.getByRole('link', { name: '판에서 다시 보기' }).click()
  await expect(page).toHaveURL(/\/seoul-mapo/)
  await expect(page.locator('[data-phase]')).toHaveAttribute('data-phase', 'play')
})

test('전국 밥값 리그에서 AI 여섯의 순위와 75곳의 오늘 결과를 본다', async ({ page }) => {
  await page.goto('/seoul-mapo')
  const payer = await payerOf(page)
  await part(page).getByRole('link', { name: '전국 대국 결과' }).click()
  await expect(page).toHaveURL('/league')
  await expect(page.getByRole('table', { name: 'AI 밥값 리그 순위' }).locator('tbody tr')).toHaveCount(6)
  const today = page.getByRole('region', { name: /오늘 동네 75곳/ }).getByRole('listitem')
  await expect(today).toHaveCount(75)
  await expect(today.filter({ hasText: '마포' })).toContainText(payer)
})
