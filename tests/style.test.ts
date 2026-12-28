import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/**
 * 화면의 여백, 글자, 색은 app/globals.css에 정해 둔 한 벌만 쓴다.
 * 그림의 일부인 글씨와 자리(판, 간판, 카드, 종이판)와 신문 지면은 저마다 치수가 있어 뺀다.
 */
const DRAWN = ['Board', 'Dice', 'Newspaper', 'PairTable', 'Pieces', 'PrintPage', 'SayCard', 'Sign', 'Swagger', 'Thumb']
const root = new URL('../components/', import.meta.url)
const sheets = readdirSync(root)
  .filter((f) => f.endsWith('.module.css') && !DRAWN.includes(f.replace('.module.css', '')))
  .map((file) => ({ file, css: readFileSync(new URL(file, root), 'utf8') }))
const tokens = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8')

/** 규칙에 맞지 않는 줄을 '파일: 줄' 꼴로 모은다 */
const breaks = (pick: RegExp, wrong: (value: string) => boolean) =>
  sheets.flatMap(({ file, css }) => [...css.matchAll(pick)].filter((m) => wrong(m[1]!)).map((m) => `${file}: ${m[0].trim()}`))

describe('화면의 한 벌', () => {
  it('글자 크기는 일곱 단계에서만 고른다', () => {
    expect(tokens.match(/--t-[a-z]+:/g)).toHaveLength(7)
    // --lead: 화면 폭에 따라 두 단계 가운데 하나, --fit: 한 줄에 맞추는 제목, --logo와 --drawn: 그려 넣은 글씨
    expect(breaks(/font(?:-size)?: ([^;]+);/g, (v) => !/^(\d+ |italic )*var\(--(t-[a-z]+|lead|fit|logo|drawn)\)|^inherit/.test(v))).toEqual([])
  })

  it('여백과 사이는 4px의 배수다. 3px 이하는 선과 글자를 맞추는 데만 쓴다', () => {
    const off = (v: string) => !v.includes('calc') && [...v.matchAll(/(-?[\d.]+)px/g)].some(([, n]) => Math.abs(Number(n)) > 3 && Number(n) % 4 !== 0)
    expect(breaks(/(?:margin|padding|gap)[a-z-]*: ([^;]+);/g, off)).toEqual([])
  })

  it('색은 종이, 담요, 별색 잉크에서 나온 것만 쓴다', () => {
    expect(breaks(/: ([^;]*#[0-9a-f]{3,8}[^;]*);/gi, () => true)).toEqual([])
  })
})
