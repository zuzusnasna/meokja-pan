import type { Metadata } from 'next'
import type { Menu } from '../board/pool.ts'
import { weekText } from '../format.ts'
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
  const url = `/${slug}${menu === 'coffee' ? '/coffee' : ''}`
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url } }
}
