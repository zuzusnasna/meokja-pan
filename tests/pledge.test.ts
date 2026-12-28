import { describe, expect, it } from 'vitest'
import type { Shop, Tier } from '@/lib/board/pool'
import { fingerprint, lidprint } from '@/lib/fingerprint'
import { newGame, type Seat, type Verdict } from '@/lib/game/engine'
import { pledgeOf } from '@/lib/game/pledge'

const shops: Shop[] = Array.from({ length: 12 }, (_, i) => ({
  slug: `s${i}`,
  name: `가게${i}`,
  sign: `가게${i}`,
  kind: '한식',
  ais: ['a'],
  hits: [1],
  asked: 4,
  times: 1,
  price: 30_000,
  tier: Math.floor(i / 3) as Tier,
  fresh: false,
  quotes: [],
}))
const human = (name: string): Seat => ({ kind: 'human', name, piece: 'mandu' })
const ai = (name: string): Seat => ({ kind: 'ai', name, piece: 'corn', ai: name })
const text = (seats: Seat[], v: Pick<Verdict, 'winner' | 'payer'>, shop: string, menu: 'bap' | 'coffee' = 'bap') => {
  const p = pledgeOf(newGame({ shops, cash: 100_000, salary: 20_000 }, seats, 1), { ...v, choices: [] }, shop, '마포', menu)
  return `${p.before}${shop}${p.after}`
}

describe('각서', () => {
  it('여럿이 두면 사람 가운데 꼴찌가 낸다', () => {
    expect(text([human('민수'), human('지영'), ai('GPT'), ai('클로드')], { winner: 0, payer: 1 }, '마포옥')).toBe(
      '본인 지영은 마포 먹자판에서 꼴찌를 하였으므로, 1등 민수가 고른 마포옥에서 밥값을 모두 낼 것을 약속합니다.',
    )
    expect(text([human('민수'), human('지영'), ai('GPT'), ai('클로드')], { winner: 2, payer: 0 }, '을밀대', 'coffee')).toBe(
      '본인 민수는 마포 먹자판에서 사람 가운데 꼴찌를 하였으므로, 1등 GPT가 고른 을밀대에서 커피값을 모두 낼 것을 약속합니다.',
    )
  })

  it('혼자 두면 낼 사람 대신 갈 곳만 정한다', () => {
    const solo = [human('만두'), ai('GPT'), ai('클로드'), ai('제미나이')]
    expect(text(solo, { winner: 0, payer: 0 }, '마포옥')).toBe(
      '본인 만두는 마포 먹자판에서 AI 셋을 이겼으므로, 직접 고른 마포옥으로 꼭 먹으러 갈 것을 약속합니다.',
    )
    expect(text(solo, { winner: 1, payer: 0 }, '을밀대')).toBe(
      '본인 만두는 마포 먹자판에서 GPT에게 졌으므로, GPT가 고른 을밀대로 군말 없이 갈 것을 약속합니다.',
    )
    expect(pledgeOf(newGame({ shops, cash: 1, salary: 1 }, solo, 1), { winner: 0, payer: 0, choices: [] }, '마포옥', '마포', 'bap').payer).toBeNull()
  })
})

describe('사람 없이 AI끼리 둔 판의 각서', () => {
  const cans = ['클로드', 'GPT', '제미나이'].map(ai)
  it('꼴찌 AI가 1등 AI가 고른 집에서 내겠다고 쓴다', () => {
    expect(text(cans, { winner: 0, payer: 1 }, '마포옥')).toBe(
      '본인 GPT는 마포 먹자판에서 꼴찌를 하였으므로, 1등 클로드가 고른 마포옥에서 밥값을 모두 낼 것을 약속합니다.',
    )
    expect(text(cans, { winner: 1, payer: 2 }, '을밀대', 'coffee')).toBe(
      '본인 제미나이는 마포 먹자판에서 꼴찌를 하였으므로, 1등 GPT가 고른 을밀대에서 커피값을 모두 낼 것을 약속합니다.',
    )
  })
  it('낼 AI의 이름이 남는다', () =>
    expect(pledgeOf(newGame({ shops, cash: 1, salary: 1 }, cans, 1), { winner: 0, payer: 1, choices: [] }, '마포옥', '마포', 'bap')).toMatchObject({
      signer: 'GPT',
      payer: 'GPT',
      winner: '클로드',
    }))
})

describe('깡통 뚜껑 도장', () => {
  it('AI마다 다르고, 다시 찍어도 같다', () => {
    const names = ['GPT', '클로드', '제미나이', '구글 AI', '네이버 브리핑', '네이버 탭']
    expect(new Set(names.map((n) => lidprint(n).join())).size).toBe(names.length)
    expect(lidprint('GPT')).toEqual(lidprint('GPT'))
  })
  it('지문과 같은 종이 자리에 들어간다', () => {
    for (const name of ['GPT', '클로드', '네이버 브리핑'])
      for (const [x, y] of [
        ...lidprint(name)
          .join(' ')
          .matchAll(/(-?[\d.]+) (-?[\d.]+)/g),
      ].map((m) => [Number(m[1]), Number(m[2])] as const))
        expect(x >= 0 && x <= 100 && y >= 0 && y <= 124, `${x} ${y}`).toBe(true)
  })
})

describe('지문', () => {
  it('같은 이름은 같은 지문, 다른 이름은 다른 지문이다', () => {
    expect(fingerprint('민수')).toEqual(fingerprint('민수'))
    expect(fingerprint('민수')).not.toEqual(fingerprint('지영'))
  })

  it('선은 모두 손가락 자국 안에 있다', () => {
    for (const name of ['민수', '지영', '만두', 'A']) {
      const lines = fingerprint(name)
      expect(lines.length).toBeGreaterThan(8)
      for (const [x, y] of [...lines.join(' ').matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const)) {
        expect(x > 0 && x < 100 && y > 0 && y < 124).toBe(true)
      }
      expect(lines.every((l) => l.startsWith('M'))).toBe(true)
    }
  })
})
