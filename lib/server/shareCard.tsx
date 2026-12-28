import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import type { CSSProperties } from 'react'
import { Figure } from '../../components/Figure.tsx'
import type { Menu, Shop } from '../board/pool.ts'
import { signFace, signLines } from '../board/sign.ts'
import { count, native, percent, weekText, won } from '../format.ts'
import { archive, regionOf, regions } from './boards.ts'
import { storiesOf } from './stories.ts'

export const shareSize = { width: 1200, height: 630 }

const font = (name: string, file: string) => ({
  name,
  data: readFileSync(join(process.cwd(), 'assets/fonts', `${file}.woff`)),
  weight: 400 as const,
  style: 'normal' as const,
})
const fonts = () => [font('jua', 'jua'), font('do', 'do-hyeon'), font('yeon', 'yeon-sung')]

const INK = '#2b1d14'
const CREAM = '#fff4d6'
const TIER = [
  ['#efb11d', INK],
  ['#3c8d5a', '#fff'],
  ['#2d69ab', '#fff'],
  ['#d63d2a', '#fff'],
] as const

const row: CSSProperties = { display: 'flex' }
const column: CSSProperties = { display: 'flex', flexDirection: 'column' }

const Trim = ({ style }: { style: CSSProperties }) => (
  <svg width="1200" height="26" viewBox="0 0 1015.400 22" style={{ position: 'absolute', left: 0, ...style }}>
    <defs>
      <pattern id="p" width="36" height="22" patternUnits="userSpaceOnUse">
        <rect width="36" height="22" fill="#c9402d" />
        <path d="M0 1.200H36M0 20.800H36" stroke="#f2dfa9" strokeWidth="2.400" />
        <path d="M18 4.500L30 11L18 17.500L6 11Z" fill="#f2dfa9" />
        <path d="M18 7.600L24.300 11L18 14.400L11.700 11Z" fill="#1d4a3a" />
        <path d="M0 6.500L4 11L0 15.500ZM36 6.500L32 11L36 15.500Z" fill="#efb11d" />
      </pattern>
    </defs>
    <rect width="1016" height="22" fill="url(#p)" />
  </svg>
)

function SignCell({ shop }: { shop: Shop }) {
  const { lines, size } = signLines(shop.sign)
  const [color, on] = TIER[shop.tier]
  return (
    <div style={{ ...column, width: 232, height: 158, margin: 5, background: '#fffaf0', border: `5px solid ${INK}` }}>
      <div style={{ ...row, height: 26, borderBottom: `4px solid ${INK}` }}>
        {Array.from({ length: 9 }, (_, i) => (
          <div key={i} style={{ width: 222 / 9, height: 22, background: i % 2 ? CREAM : color }} />
        ))}
      </div>
      <div
        style={{
          ...column,
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          color: INK,
          fontFamily: signFace(shop.sign),
          fontSize: Math.min(size * 196, 78 / lines.length),
          lineHeight: 1.06,
        }}
      >
        {lines.map((l) => (
          <div key={l}>{l}</div>
        ))}
      </div>
      <div
        style={{
          ...row,
          height: 36,
          alignItems: 'center',
          justifyContent: 'center',
          color: on,
          background: color,
          borderTop: `4px solid ${INK}`,
          fontFamily: 'do',
          fontSize: 25,
        }}
      >
        {won(shop.price)}
      </div>
    </div>
  )
}

/** 단체방에 주소를 붙이면 뜨는 그림. 그 동네 판에 오른 간판 여섯 개를 보여 준다. */
export async function shareCard(slug: string, menu: Menu) {
  // 그림 그리는 도구는 svg 안의 컴포넌트를 모르므로 말 그림을 미리 글자로 바꿔 넘긴다.
  const { renderToStaticMarkup } = await import('react-dom/server')
  const mandu = `data:image/svg+xml;base64,${Buffer.from(renderToStaticMarkup(<Figure kind="mandu" />).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')).toString('base64')}`
  const region = regionOf(slug)!
  const pool = archive.pools[slug]![menu].filter((s) => signFace(s.sign) !== 'plex')
  // 골목마다 고르게 보이도록 비싼 골목에서 두 집씩, 나머지에서 한 집씩 고른다.
  const pick = [3, 3, 2, 2, 1, 0].reduce<Shop[]>((list, tier) => {
    const next = pool.filter((s) => s.tier === tier && !list.includes(s)).at(-1)
    return next ? [...list, next] : list
  }, [])
  return new ImageResponse(
    <div style={{ ...row, position: 'relative', width: '100%', height: '100%', color: CREAM, background: '#1d4a3a', fontFamily: 'jua' }}>
      <Trim style={{ top: 0 }} />
      <Trim style={{ bottom: 0 }} />
      <div style={{ ...column, width: 590, padding: '62px 0 0 58px' }}>
        <div style={{ ...row, position: 'relative', height: 92, fontFamily: 'yeon', fontSize: 88, lineHeight: 1 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, color: CREAM, WebkitTextStroke: `16px ${CREAM}` }}>먹자판</div>
          <div style={{ position: 'absolute', left: 0, top: 0, color: '#d63d2a' }}>먹자판</div>
        </div>
        <div style={{ marginTop: 34, fontSize: region.nick.length > 3 ? 116 : 150, lineHeight: 1, letterSpacing: '-0.03em' }}>{region.nick}</div>
        <div style={{ marginTop: 14, fontSize: 42, lineHeight: 1.3 }}>{menu === 'bap' ? '맛집으로 까는 보드게임' : '카페로 까는 보드게임'}</div>
        <div style={{ ...column, marginTop: 26, color: '#ffd766', fontSize: 34, lineHeight: 1.35 }}>
          <div>이긴 사람이 고르고,</div>
          <div>진 사람이 쏩니다</div>
        </div>
      </div>
      <div
        style={{
          ...row,
          position: 'absolute',
          right: 40,
          top: 44,
          width: 512,
          flexWrap: 'wrap',
          padding: 8,
          background: '#f4e7c5',
          border: `6px solid ${INK}`,
          transform: 'rotate(2.5deg)',
        }}
      >
        {pick.map((s) => (
          <SignCell key={s.slug} shop={s} />
        ))}
      </div>
      <img src={mandu} width={190} height={190} alt="" style={{ position: 'absolute', left: 408, bottom: 44 }} />
      <div style={{ position: 'absolute', left: 58, bottom: 44, color: '#d5e2d0', fontFamily: 'do', fontSize: 24 }}>출처: GenRank.com</div>
    </div>,
    { ...shareSize, fonts: fonts() },
  )
}

/** 먹자신문의 1면 머리기사를 옮긴 그림 */
export function newsCard() {
  const { models, tally } = storiesOf(archive)
  const { by, total } = tally.bap
  const rows = by.slice(1, models + 1).map((n, i) => [i + 1, n] as const)
  return new ImageResponse(
    <div style={{ ...column, width: '100%', height: '100%', padding: '40px 60px', color: INK, background: '#f1e8d2', fontFamily: 'jua' }}>
      <div style={{ ...row, alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 14, borderBottom: `6px solid ${INK}` }}>
        <div style={{ color: '#d63d2a', fontFamily: 'yeon', fontSize: 92, lineHeight: 1 }}>먹자신문</div>
        <div style={{ ...column, alignItems: 'flex-end', fontSize: 25, lineHeight: 1.35 }}>
          <div>{`${weekText(archive.week)} 측정`}</div>
          <div>출처: GenRank.com</div>
        </div>
      </div>
      <div style={{ ...column, marginTop: 26, fontSize: 66, lineHeight: 1.18, letterSpacing: '-0.02em' }}>
        <div>{`AI ${native(models)} 곳이 입을 모은 밥집,`}</div>
        <div>{`동네 ${regions.length}곳에서 ${count(by[models]!)}곳뿐`}</div>
      </div>
      <div style={{ ...column, marginTop: 28 }}>
        {rows.map(([ais, n]) => (
          <div key={ais} style={{ ...row, alignItems: 'center', height: 40, fontSize: 25 }}>
            <div style={{ width: 170 }}>{ais === models ? `${native(models)} 곳 모두` : `AI ${ais}곳`}</div>
            <div style={{ width: Math.max(4, (n / by[1]!) * 700), height: 25, background: ais === models ? '#d63d2a' : '#c3ad7c' }} />
            <div style={{ marginLeft: 14, color: ais === models ? '#d63d2a' : INK }}>{`${count(n)}곳 (${percent(n, total)})`}</div>
          </div>
        ))}
      </div>
    </div>,
    { ...shareSize, fonts: fonts() },
  )
}
