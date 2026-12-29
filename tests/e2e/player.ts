import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { expect, type Page } from '@playwright/test'
import type { Archive } from '@/lib/board/archive'
import { deal } from '@/lib/board/deal'
import { aiAction, pickOpponents } from '@/lib/game/ai'
import { play, type Action, type Game } from '@/lib/game/engine'
import { seatTable } from '@/lib/game/table'

/** 같은 쪽지가 나오게 난수를 정해 둔다. */
export const fixSlips = (page: Page, seed: number) =>
  page.addInitScript((s) => {
    crypto.getRandomValues = ((a: Uint32Array) => {
      a[0] = s
      return a
    }) as typeof crypto.getRandomValues
  }, seed)

/** 판 가운데의 통 하나 */
export const can = (page: Page, name: string) => page.locator('label[data-ai]').filter({ hasText: name })

/** 첫 화면에서 고른 AI에게 묻는 큰 단추. 누르면 바로 판이 시작된다. */
export const askButton = (page: Page) => page.getByRole('button', { name: /에게 묻기$/ })

/** 읽을 시간을 다 기다리지 않도록 화면의 타이머를 빨리 돌린다. 지장을 누르고 있는 시간(650ms)은 그대로 둔다. */
export const hurry = (page: Page) =>
  page.addInitScript(() => {
    const wait = window.setTimeout
    window.setTimeout = ((run: () => void, ms = 0) => wait(run, ms === 650 ? ms : ms / 8)) as typeof window.setTimeout
  })

/** 묻고 사면서 until이 보일 때까지 둔다. 택시를 타면 출발로 간다. 결말의 버튼은 누르지 않는다. */
export async function playUntil(page: Page, until: string) {
  await expect(async () => {
    if ((await page.locator(until).count()) === 0) {
      const go = page.locator('[data-go=ask]:visible, [data-go=buy]:visible').first()
      if (await page.getByText('판에서 가고 싶은 칸을 누르세요').isVisible()) await page.locator('[data-cell="0"]').click({ timeout: 800 })
      else if (await go.isVisible()) await go.click({ timeout: 800 })
    }
    expect(await page.locator(until).count()).toBeGreaterThan(0)
  }).toPass({ timeout: 50_000, intervals: [50] })
}

interface Saved {
  region: string
  week: string
  game: { round: number; turn: number; stage: { name: string }; players: { at: number; cash: number }[] }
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
  await expect(askButton(page)).toBeVisible()
  return release
}

const { week, pools } = JSON.parse(gunzipSync(readFileSync('data/boards.json.gz')).toString()) as Archive
const mapo = deal(pools['seoul-mapo']!.bap, 1)
/** 두던 판 자리(localStorage의 meokja-pan:1:game)에 넣을 수 있는 모양 */
const kept = (game: Game) => ({ region: 'seoul-mapo', nick: '마포', menu: 'bap', week, deal: 1, game, at: Date.now() })
const seated = () => seatTable(mapo, ['민수', '지영'], 2, pickOpponents(mapo, 2, 1), 1)

/** 민수와 지영이 AI 둘과 끝까지 둔 마포 판 */
export function finishedGame() {
  const [ai] = mapo.shops.at(-1)!.ais
  const human = ({ stage }: Game): Action =>
    stage.name === 'offer' ? { type: 'buy' } : stage.name === 'taxi' ? { type: 'ride', to: 0 } : { type: 'ask', ai: ai! }
  let game = seated()
  while (game.stage.name !== 'over') game = play(game, game.seats[game.turn]!.kind === 'ai' ? aiAction(game) : human(game)).at(-1)!.game
  return kept(game)
}

/** 민수가 가게 여섯 곳을 가진 채 할 일을 고를 차례인 마포 판 */
export function busyGame(stage: Game['stage'] = { name: 'ask' }) {
  const game = seated()
  return kept({ ...game, stage, round: 6, plots: game.plots.map((p, i) => (i % 2 === 0 ? { ...p, owner: 0 } : p)) })
}
