import { expect, type Page } from '@playwright/test'

/** 같은 주사위가 나오게 난수를 정해 둔다. */
export const fixDice = (page: Page, seed: number) =>
  page.addInitScript((s) => {
    crypto.getRandomValues = ((a: Uint32Array) => {
      a[0] = s
      return a
    }) as typeof crypto.getRandomValues
  }, seed)

/** 읽을 시간을 다 기다리지 않도록 화면의 타이머를 빨리 돌린다. 지장을 누르고 있는 시간(650ms)은 그대로 둔다. */
export const hurry = (page: Page) =>
  page.addInitScript(() => {
    const wait = window.setTimeout
    window.setTimeout = ((run: () => void, ms = 0) => wait(run, ms === 650 ? ms : ms / 8)) as typeof window.setTimeout
  })

/** 굴리고, 사고, 카드를 넘기며 until이 보일 때까지 둔다. 택시를 타면 출발로 간다. 결말의 버튼은 누르지 않는다. */
export async function playUntil(page: Page, until: string) {
  await expect(async () => {
    if ((await page.locator(until).count()) === 0) {
      const go = page.locator('[data-go=roll]:visible, [data-go=buy]:visible, [data-go=card]:visible').first()
      if (await page.getByText('판에서 가고 싶은 칸을 누르세요').isVisible()) await page.locator('[data-cell="0"]').click({ timeout: 800 })
      else if (await go.isVisible()) await go.click({ timeout: 800 })
    }
    expect(await page.locator(until).count()).toBeGreaterThan(0)
  }).toPass({ timeout: 50_000, intervals: [50] })
}

interface Saved {
  region: string
  week: string
  game: { round: number; turn: number; stage: { name: string }; players: { at: number; cash: number }[]; dice: [number, number] }
}

/** 브라우저에 저장된 두던 판 */
export const savedGame = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('meokja-pan:1:game') ?? 'null') as Saved | null)

/** 화면은 먼저 보이고 스크립트는 붙잡혀 있는 느린 휴대폰. 돌려주는 함수를 부르면 스크립트가 켜진다. */
export async function slowPhone(page: Page, path: string) {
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
