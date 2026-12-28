import type { Metadata } from 'next'
import type { Menu } from '../board/pool.ts'
import { weekText } from '../format.ts'
import { boardPath, printPath } from '../links.ts'
import { archive, regionOf } from './boards.ts'

/** 동네마다 제목과 설명이 다르다. 설명에는 실제로 판에 오르는 가게 이름이 들어간다. */
export function regionMeta(slug: string, menu: Menu): Metadata {
  const region = regionOf(slug)
  if (!region) return {}
  const what = menu === 'bap' ? '맛집' : '카페'
  const names = archive.pools[slug]![menu].slice(-4)
    .reverse()
    .map((s) => s.sign)
    .join(', ')
  const title = `${region.nick} ${what} 먹자판`
  const description =
    `AI가 추천한 ${region.nick} ${what}으로 까는 보드게임. ${names} 등 ${archive.pools[slug]![menu].length}곳이 판에 오릅니다. 이긴 사람이 고르고, 진 사람이 쏩니다. ${weekText(archive.week)} 측정, 출처 GenRank.com.`.replace(
      '카페으로',
      '카페로',
    )
  const url = boardPath(slug, menu)
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } }
}

export function printMeta(slug: string, menu: Menu): Metadata {
  const region = regionOf(slug)
  if (!region) return {}
  const what = menu === 'bap' ? '맛집' : '카페'
  const title = `${region.nick} ${what} 보드게임 인쇄판, A4 5장`
  const description = `AI가 추천한 ${region.nick} ${what} 열두 곳으로 만든 종이 보드게임입니다. 판, 땅문서, 한마디 카드, 각서, 말, 주사위, 돈을 A4 다섯 장으로 뽑아 바로 놀 수 있습니다. 출처 GenRank.com.`
  const url = printPath(slug, menu)
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } }
}
