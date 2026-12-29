import type { Metadata } from 'next'
import type { Menu, Shop } from '../board/pool.ts'
import { faceOf } from '../ais.ts'
import { dayText } from '../day.ts'
import { josa, native, weekText } from '../format.ts'
import { matchOf } from '../game/match.ts'
import { askPath, boardPath, dayImage, matchPath, printPath, shopPath } from '../links.ts'
import type { Region } from '../regions.ts'
import { archive, modelsInOrder, regionOf } from './boards.ts'

/** 동네가 없는 쪽을 나눌 때 쓰는 그림 */
export const HOME_IMAGE = '/opengraph-image.png'

/**
 * 쪽마다 다른 제목, 설명, 대표 주소를 한 번에 적는다.
 * image를 비우면 그 쪽 폴더에 있는 opengraph-image가 쓰인다.
 */
export function pageMeta({ title, description, url, image }: { title: string; description: string; url: string; image?: string }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: 'website',
      siteName: '먹자판',
      locale: 'ko_KR',
      title,
      description,
      url,
      ...(image && { images: [{ url: image, width: 1200, height: 630, alt: `${title}. 먹자판` }] }),
    },
  }
}

export const WHAT: Record<Menu, string> = { bap: '맛집', coffee: '카페' }

/** 동네마다 제목과 설명이 다르다. 설명에는 실제로 판에 오르는 가게 이름이 들어간다. */
export function regionMeta(slug: string, menu: Menu): Metadata {
  const region = regionOf(slug)
  if (!region) return {}
  const what = WHAT[menu]
  const bill = menu === 'bap' ? '밥값' : '커피값'
  const pool = archive.pools[slug]![menu]
  const names = pool
    .slice(-4)
    .reverse()
    .map((s) => s.sign)
    .join(', ')
  return pageMeta({
    title: `AI를 주사위로 쓰는 ${region.nick} ${bill} 내기`,
    description: `오늘 ${region.nick} ${menu === 'bap' ? '밥은' : '커피는'} 누가 쏠까요? AI 하나에게 ${josa(what, '을/를')} 물으면 그 AI가 실제로 댄 집 하나가 나오고, 말이 그 집으로 갑니다. ${names} 등 ${pool.length}곳이 판에 오르고, 꼴찌가 ${bill}을 냅니다. ${weekText(archive.week)} 측정, 출처 GenRank.com.`,
    url: boardPath(slug, menu),
  })
}

/** 질문마다 따로 열리는 쪽. 물은 말이 제목이고, 이번 주에 맨 먼저 댄 집이 설명이 된다. */
export function askMeta(slug: string, menu: Menu): Metadata {
  const region = regionOf(slug)
  if (!region) return {}
  const { firsts } = archive.weeks[slug]![menu].at(-1)!
  const said = modelsInOrder.flatMap((m) => firsts.filter((f) => f.ai === m)).slice(0, 3)
  const picks = said.map((f) => `${josa(faceOf(f.ai).name, '은/는')} ${f.sign}`).join(', ')
  return pageMeta({
    title: `“${region.nick} ${WHAT[menu]} 추천해 줘”에 AI ${native(modelsInOrder.length)} 곳이 한 답`,
    description: `맨 먼저 댄 집이 ${picks}입니다. AI마다 네 주 동안 부른 집과 한 말을 답변 원문과 함께 나란히 봅니다. ${weekText(archive.week)} 측정, 출처 GenRank.com.`,
    url: askPath(slug, menu),
  })
}

/** 그날의 대국. 누가 쏘고 어디로 가는지가 제목과 설명이 된다. */
export function matchMeta(slug: string, menu: Menu, day: string): Metadata {
  const region = regionOf(slug)
  if (!region) return {}
  const { game, winner, payer, shop } = matchOf(archive.pools[slug]![menu], modelsInOrder, { region: slug, day, menu })
  const [top, last] = [game.seats[winner]!.name, game.seats[payer]!.name]
  const board = `${region.nick} ${menu === 'bap' ? '밥판' : '커피판'}`
  return pageMeta({
    title: `${dayText(day)} ${board} AI 대국, ${josa(last, '이/가')} 쏩니다`,
    description: `AI ${josa(native(modelsInOrder.length), '이/가')} 저마다 자기가 추천한 집에만 돈을 걸고 둔 ${board}입니다. 1등 ${josa(top, '이/가')} ${josa(game.board.shops[shop]!.sign, '을/를')} 고르고 꼴찌 ${josa(last, '이/가')} ${menu === 'bap' ? '밥값' : '커피값'}을 냅니다. 차례마다 어느 집을 댔고 재산이 어떻게 되었는지 기보로 봅니다. ${weekText(archive.week)} 측정, 출처 GenRank.com.`,
    url: matchPath(slug, menu),
    image: dayImage(matchPath(slug, menu), day),
  })
}

export function printMeta(slug: string, menu: Menu): Metadata {
  const region = regionOf(slug)
  if (!region) return {}
  const what = WHAT[menu]
  return pageMeta({
    title: `${region.nick} ${what} 걸고 하는 종이 보드게임, A4 5장`,
    description: `AI가 추천한 ${region.nick} ${what} 열두 곳으로 만든 종이 보드게임입니다. 판, 땅문서, AI가 댄 집이 적힌 주사위 여섯 개, 말, 각서, 돈을 A4 다섯 장으로 뽑아 바로 놀 수 있습니다. 출처 GenRank.com.`,
    url: printPath(slug, menu),
    image: `${boardPath(slug, menu)}/opengraph-image`,
  })
}

const KIND: Record<string, string> = { 한식: '한식집', 양식: '양식집', 중식: '중식집', 일식: '일식집', 식당: '밥집' }
/** '한식' → '한식집' */
export const kindOf = (shop: Shop) => KIND[shop.kind] ?? shop.kind

/** 가게마다 따로 열리는 쪽. 이 집이 AI의 답에 몇 번 나왔는지가 제목이 된다. */
export function shopMeta(region: Region, menu: Menu, shop: Shop, week: string): Metadata {
  const models = Object.keys(archive.models).length
  return pageMeta({
    title: `${shop.sign}, AI가 ${shop.times}번 부른 ${region.nick} ${menu === 'coffee' ? '카페' : kindOf(shop)}`,
    description: `AI ${native(models)} 곳에 ${shop.asked * models}번 물었더니 ${shop.times}번 나온 ${region.nick} ${menu === 'coffee' ? '카페' : kindOf(shop)} ${shop.name}. 어느 AI가 몇 번 불렀고 뭐라고 소개했는지 답변 원문과 함께 봅니다. ${weekText(week)} 측정, 출처 GenRank.com.`,
    url: shopPath(region.slug, shop.slug),
  })
}
