import { expect, test } from '@playwright/test'
import { hurdles, onFelt } from './axe'
import { fixDice, hurry, playUntil, savedGame } from './player'

test('둘이서 한 판을 끝까지 두고 각서에 지장을 찍는다', async ({ page }) => {
  await hurry(page)
  await fixDice(page, 7)
  await page.goto('/')
  await page.getByText('둘', { exact: true }).click()
  await page.getByLabel('1번째 사람 이름').fill('민수')
  await page.getByLabel('2번째 사람 이름').fill('지영')
  const guests = page.locator('form li:visible').filter({ hasNot: page.locator('input') })
  await expect(guests).toHaveCount(2)
  const ais = await guests.allInnerTexts()
  await page.getByRole('button', { name: '주사위 굴리기' }).click()
  const seats = page.getByRole('list', { name: '참가자와 남은 돈' }).locator('b')
  expect((await seats.allInnerTexts()).slice(2), '빈자리에 보인 AI가 그대로 앉는다').toEqual(ais)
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
  const maps = { '네이버 지도로 가기': 'https://map.naver.com/p/search/', 카카오맵: 'https://map.kakao.com/link/search/' }
  for (const [name, start] of Object.entries(maps)) {
    const href = decodeURIComponent((await page.getByRole('link', { name }).getAttribute('href'))!)
    expect(href.startsWith(start)).toBe(true)
    expect(href, '이름이 같은 다른 동네 집이 나오지 않게 동네와 함께 찾는다').toContain('마포')
  }
  await expect(page.getByRole('heading', { name: '쏜 기록장' })).toBeVisible()
  expect(await savedGame(page), '끝난 판은 다시 열리지 않는다').toBeNull()

  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: undefined }))
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: '각서 보내기' }).click()])
  expect(file.suggestedFilename()).toMatch(/^먹자판-각서-.+\.png$/)

  await page.getByRole('button', { name: '한 판 더' }).click()
  await expect(page.getByLabel('1번째 사람 이름')).toHaveValue('민수')
})

test('두는 화면과 땅문서에서도 글씨가 읽히고 단추마다 이름이 있다', async ({ page }) => {
  await fixDice(page, 3)
  await page.goto('/seoul-seongdong')
  await page.locator('[data-go=start]').click()
  await expect(page.locator('[data-go=buy]')).toBeVisible()
  expect(await hurdles(page), '두는 화면').toEqual([])
  expect(await onFelt(page.getByRole('link', { name: '출처: GenRank.com' }).first()), '담요 위의 출처').toBeGreaterThan(4.5)
  await page.getByRole('button', { name: '땅문서 자세히' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await hurdles(page), '땅문서').toEqual([])
})

test('AI 차례에 새로고침해도 방금 산 집이 남는다', async ({ page }) => {
  await fixDice(page, 3)
  await page.goto('/seoul-seongdong')
  await page.locator('[data-go=start]').click()
  await page.locator('[data-go=buy]').click()
  const players = page.getByRole('list', { name: '참가자와 남은 돈' }).getByRole('listitem')
  await expect(players.nth(1), 'AI 차례로 넘어간다').toHaveAttribute('aria-current', 'true')
  await page.reload()
  await expect(players.first()).toContainText('가게 1')
})

test('새로고침해도 두던 판이 그대로다', async ({ page }) => {
  await hurry(page)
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

test('오래 비워 둔 판도 이어서 둔다', async ({ page }) => {
  await hurry(page)
  await fixDice(page, 3)
  await page.goto('/busan')
  await page.locator('[data-go=start]').click()
  await playUntil(page, 'text=2/8라운드')
  await playUntil(page, '[data-go=roll]')
  // 다섯 시간 전에 두던 판으로 바꾼다
  await page.evaluate(() => {
    const key = 'meokja-pan:1:game'
    const game = JSON.parse(localStorage.getItem(key)!)
    localStorage.setItem(key, JSON.stringify({ ...game, at: game.at - 5 * 3600_000 }))
  })
  const before = await savedGame(page)
  await page.goto('/')
  const resume = page.getByRole('link', { name: '부산 판 이어서 하기' })
  await expect(resume, '스크롤하지 않아도 보인다').toBeInViewport({ ratio: 1 })
  await resume.click()
  await expect(page.locator('[data-phase=play]')).toBeVisible()
  await expect(page).toHaveURL('/busan')
  await expect(page.getByText(`${before!.game.round}/8라운드`)).toBeVisible()
  for (const [i, p] of before!.game.players.entries()) await expect(page.locator(`[data-piece="${i}"]`)).toHaveAttribute('data-at', String(p.at))
})

test('버튼을 두 번 빨리 눌러도 주사위는 한 번만 구른다', async ({ page }) => {
  await hurry(page)
  await fixDice(page, 5)
  const roll = async (times: 1 | 2) => {
    await page.goto('/')
    await page.evaluate(() => localStorage.removeItem('meokja-pan:1:game'))
    await page.reload()
    await page.locator('[data-go=start]').click({ clickCount: times })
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

test('자판만으로 첫 주사위를 굴린다', async ({ page }) => {
  await page.goto('/')
  await page.locator('[data-go=start]').focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('[data-phase=play]')).toBeVisible()
  await expect(page.locator('[data-piece="0"]'), '첫 차례의 말이 출발을 떠났다').not.toHaveAttribute('data-at', '0')
})

test('판 가운데의 주사위를 눌러도 시작된다', async ({ page }) => {
  await page.goto('/')
  // 글자 위에 덮인 투명한 단추가 누른 것을 받는다
  await page.getByText('주사위를 누르면 시작합니다').click({ force: true })
  await expect(page.locator('[data-phase=play]')).toBeVisible()
  await expect(page.locator('[data-piece="0"]')).not.toHaveAttribute('data-at', '0')
})

test.describe('움직임을 켜 둔 화면', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })

  test('말이 가는 도중에 접으면 새 판의 말은 출발에 있다', async ({ page }) => {
    await fixDice(page, 7)
    await page.goto('/')
    await page.locator('[data-go=start]').click()
    const piece = page.locator('[data-piece="0"]')
    await expect(piece).not.toHaveAttribute('data-at', '0')
    await page.getByRole('button', { name: '판 접기' }).click()
    await page.getByRole('button', { name: '접는다' }).click()
    await page.waitForTimeout(1500)
    await expect(piece, '접은 판의 움직임이 새 판에 남지 않는다').toHaveAttribute('data-at', '0')
  })
})
