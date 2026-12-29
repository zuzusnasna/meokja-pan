import { describe, expect, it } from 'vitest'
import type { Board } from '@/lib/board/deal'
import type { Shop, Tier } from '@/lib/board/pool'
import { newGame, type Event, type Seat } from '@/lib/game/engine'
import { lineOf } from '@/lib/game/lines'

const signs = ['달밤국수', '마포옥', ...Array.from({ length: 10 }, (_, i) => `가게${i}`)]
const shops: Shop[] = signs.map((sign, i) => ({
  slug: `s${i}`,
  name: sign,
  sign,
  kind: '한식',
  ais: ['openai/gpt-6-luna'],
  hits: [1],
  asked: 4,
  times: 1,
  price: 30_000,
  tier: Math.floor(i / 3) as Tier,
  fresh: false,
  quotes: [],
}))
const board: Board = { shops, cash: 120_000, salary: 20_000 }
const seats: Seat[] = [
  { kind: 'human', name: '민수', piece: 'mandu' },
  { kind: 'human', name: '지영', piece: 'pot' },
  { kind: 'ai', name: 'GPT', ai: 'openai/gpt-6-luna', piece: 'tuna' },
  { kind: 'ai', name: '클로드', ai: 'anthropic/claude', piece: 'peach' },
]
const g = newGame(board, seats, 1)
const say = (e: Event) => lineOf(e, g).text

describe('lineOf: 벌어진 일을 한 문장으로 말한다', () => {
  it.each<[Event, string]>([
    [{ type: 'turn', seat: 0, round: 1 }, '민수 차례'],
    [{ type: 'answer', seat: 1, ai: 'openai/gpt-6-luna', shop: 1, same: false }, 'GPT가 마포옥을 댔습니다'],
    [{ type: 'answer', seat: 1, ai: 'openai/gpt-6-luna', shop: 1, same: true }, 'GPT가 또 마포옥을 댔습니다. 모퉁이로 갑니다'],
    [{ type: 'answer', seat: 3, ai: 'anthropic/claude', shop: null, same: false }, '클로드가 아는 집이 이 판에 없습니다. 모퉁이로 갑니다'],
    [{ type: 'salary', seat: 0, amount: 20_000 }, '출발을 지나 월급 2만원'],
    [{ type: 'offer', seat: 0, shop: 1 }, '빈 가게입니다. 살까요?'],
    [{ type: 'offer', seat: 2, shop: 1 }, 'GPT가 마포옥 앞에 섰습니다'],
    [{ type: 'bought', seat: 1, shop: 0, price: 30_000 }, '지영이 달밤국수를 샀습니다'],
    [{ type: 'bought', seat: 2, shop: 1, price: 30_000 }, 'GPT가 마포옥을 샀습니다. 자기가 댄 집입니다'],
    [{ type: 'passed', seat: 2, shop: 0, why: 'cash' }, 'GPT가 지나갑니다. 돈이 모자랍니다'],
    [{ type: 'passed', seat: 0, shop: 0, why: 'cash' }, '돈이 모자라 지나갑니다'],
    [{ type: 'passed', seat: 0, shop: 0, why: 'choice' }, '민수가 그냥 지나갑니다'],
    [{ type: 'bill', seat: 0, to: 2, shop: 1, amount: 15_000 }, 'GPT의 가게입니다. 밥값 1만 5천원'],
    [{ type: 'paid', seat: 0, to: 1, shop: 1, amount: 15_000 }, '민수가 지영에게 1만 5천원을 냈습니다'],
    [{ type: 'sold', seat: 0, shop: 1, amount: 15_000 }, '돈이 모자라 마포옥을 1만 5천원에 넘깁니다'],
    [{ type: 'broke', seat: 1 }, '지영 파산'],
    [{ type: 'stamp', seat: 0, shop: 1, stamps: 2 }, '단골 도장 2개. 밥값이 올랐습니다'],
    [{ type: 'rest', seat: 1 }, '웨이팅에 걸렸습니다. 다음 차례를 쉽니다'],
    [{ type: 'skip', seat: 1 }, '지영은 줄을 서느라 한 번 쉽니다'],
    [{ type: 'party', seat: 0, paid: [0, 5000, 5000, 5000] }, '회식! 민수가 모두에게서 1만 5천원을 걷었습니다'],
    [{ type: 'taxi', seat: 0 }, '택시를 잡았습니다. 갈 칸을 누르세요'],
    [{ type: 'taxi', seat: 2 }, 'GPT가 택시를 잡았습니다'],
  ])('%j', (event, text) => expect(say(event)).toBe(text))
})
