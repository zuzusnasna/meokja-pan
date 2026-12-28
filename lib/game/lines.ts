import { josa, won } from '../format.ts'
import type { Event, Game } from './engine.ts'

export interface Line {
  text: string
  tone: 'plain' | 'good' | 'bad'
}

const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열', '열한', '열두']

/** AI의 행동은 사실만 적는다. AI가 하지 않은 말을 지어내지 않는다. */
export function lineOf(e: Event, g: Game): Line {
  const name = (seat: number) => g.seats[seat]!.name
  const isAi = (seat: number) => g.seats[seat]!.kind === 'ai'
  const shop = (i: number) => g.board.shops[i]!.sign
  const plain = (text: string): Line => ({ text, tone: 'plain' })
  const good = (text: string): Line => ({ text, tone: 'good' })
  const bad = (text: string): Line => ({ text, tone: 'bad' })

  switch (e.type) {
    case 'turn':
      return plain(`${name(e.seat)} 차례`)
    case 'dice':
      return plain(`${josa(String(e.dice[0]), '과/와')} ${e.dice[1]}, ${COUNT[e.dice[0] + e.dice[1]]} 칸`)
    case 'move':
      return plain(`${josa(name(e.seat), '이/가')} 갑니다`)
    case 'salary':
      return good(`출발을 지나 월급 ${won(e.amount)}`)
    case 'offer':
      return plain(isAi(e.seat) ? `${josa(name(e.seat), '이/가')} ${shop(e.shop)} 앞에 섰습니다` : '빈 가게입니다. 살까요?')
    case 'bought':
      return good(
        isAi(e.seat)
          ? `${josa(name(e.seat), '이/가')} 샀습니다. 자기가 부른 집입니다`
          : `${josa(name(e.seat), '이/가')} ${josa(shop(e.shop), '을/를')} 샀습니다`,
      )
    case 'passed':
      if (e.why === 'unknown') return plain(`${josa(name(e.seat), '이/가')} 지나갑니다. 부른 적 없는 집입니다`)
      if (e.why === 'cash') return plain(isAi(e.seat) ? `${josa(name(e.seat), '이/가')} 지나갑니다. 돈이 모자랍니다` : '돈이 모자라 지나갑니다')
      return plain(`${josa(name(e.seat), '이/가')} 그냥 지나갑니다`)
    case 'bill':
      return bad(`${name(e.to)}의 가게입니다. 밥값 ${won(e.amount)}`)
    case 'paid':
      return bad(`${josa(name(e.seat), '이/가')} ${name(e.to)}에게 ${josa(won(e.amount), '을/를')} 냈습니다`)
    case 'sold':
      return bad(`돈이 모자라 ${josa(shop(e.shop), '을/를')} ${won(e.amount)}에 넘깁니다`)
    case 'broke':
      return bad(`${name(e.seat)} 파산`)
    case 'stamp':
      return good(`단골 도장 ${e.stamps}개. 밥값이 올랐습니다`)
    case 'visit':
      return plain('도장을 다 모은 단골집입니다')
    case 'card':
      return plain(`${josa(shop(e.shop), '으로/로')} 갑니다`)
    case 'rest':
      return bad('웨이팅에 걸렸습니다. 다음 차례를 쉽니다')
    case 'skip':
      return plain(`${josa(name(e.seat), '은/는')} 줄을 서느라 한 번 쉽니다`)
    case 'party':
      return good(`회식! ${josa(name(e.seat), '이/가')} 모두에게서 ${josa(won(e.paid.reduce((a, b) => a + b, 0)), '을/를')} 걷었습니다`)
    case 'taxi':
      return plain(isAi(e.seat) ? `${josa(name(e.seat), '이/가')} 택시를 잡았습니다` : '택시를 잡았습니다. 갈 칸을 누르세요')
    case 'ride':
      return plain(`${josa(name(e.seat), '이/가')} 택시를 타고 갑니다`)
    case 'again':
      return good('같은 눈! 한 번 더 굴립니다')
    case 'over':
      return plain('판이 끝났습니다')
  }
}
