import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import type { CSSProperties } from 'react'
import { Figure, type FigureKind } from '../../components/Figure.tsx'
import type { Menu, Shop } from '../board/pool.ts'
import { signFace, signLines } from '../board/sign.ts'
import { faceOf } from '../ais.ts'
import { native, percent, weekText, won } from '../format.ts'
import { CREAM, INK, RED, STREET, WOOL } from '../palette.ts'
import type { Region } from '../regions.ts'
import { HOME_REGION } from '../site.ts'
import { strokesOf, TALLY } from '../tally.ts'
import { archive, modelsInOrder, regionOf } from './boards.ts'
import { kindOf } from './meta.ts'
import { storiesOf } from './stories.ts'

export const shareSize = { width: 1200, height: 630 }

const font = (name: string, file: string) => ({
  name,
  data: readFileSync(join(process.cwd(), 'assets/fonts', `${file}.woff`)),
  weight: 400 as const,
  style: 'normal' as const,
})
const fonts = () => [font('jua', 'jua'), font('do', 'do-hyeon'), font('yeon', 'yeon-sung')]

/** 간판 바탕색과 그 위에 얹는 글자색 */
const TIER = STREET.map((color, i) => [color, i === 0 ? INK : '#fff'] as const)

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
  const [color, on] = TIER[shop.tier]!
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

/** 그림 그리는 도구는 svg 안의 컴포넌트를 모르므로 말 그림을 미리 글자로 바꿔 넘긴다. */
async function pictures() {
  const { renderToStaticMarkup } = await import('react-dom/server')
  return (kind: FigureKind) =>
    `data:image/svg+xml;base64,${Buffer.from(renderToStaticMarkup(<Figure kind={kind} />).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')).toString('base64')}`
}

/** 단체방에 주소를 붙이면 뜨는 그림. 그 동네 판에 오른 간판 여섯 개를 보여 준다. */
export async function shareCard(slug: string, menu: Menu) {
  const mandu = (await pictures())('mandu')
  const region = regionOf(slug)!
  const pool = archive.pools[slug]![menu].filter((s) => signFace(s.sign) !== 'plex')
  // 골목마다 고르게 보이도록 비싼 골목에서 두 집씩, 나머지에서 한 집씩 고른다.
  const pick = [3, 3, 2, 2, 1, 0].reduce<Shop[]>((list, tier) => {
    const next = pool.filter((s) => s.tier === tier && !list.includes(s)).at(-1)
    return next ? [...list, next] : list
  }, [])
  return new ImageResponse(
    <div style={{ ...row, position: 'relative', width: '100%', height: '100%', color: CREAM, background: WOOL, fontFamily: 'jua' }}>
      <Trim style={{ top: 0 }} />
      <Trim style={{ bottom: 0 }} />
      <div style={{ ...column, width: 590, padding: '62px 0 0 58px' }}>
        <div style={{ ...row, position: 'relative', height: 92, fontFamily: 'yeon', fontSize: 88, lineHeight: 1 }}>
          <div style={{ position: 'absolute', left: 0, top: 0, color: CREAM, WebkitTextStroke: `16px ${CREAM}` }}>먹자판</div>
          <div style={{ position: 'absolute', left: 0, top: 0, color: RED }}>먹자판</div>
        </div>
        <div style={{ marginTop: 34, fontSize: region.nick.length > 3 ? 116 : 150, lineHeight: 1, letterSpacing: '-0.03em' }}>{region.nick}</div>
        <div style={{ marginTop: 14, fontSize: 42, lineHeight: 1.3 }}>{menu === 'bap' ? '맛집 걸고 하는 밥값 내기' : '카페 걸고 하는 커피값 내기'}</div>
        <div style={{ ...column, marginTop: 26, color: '#ffd766', fontSize: 34, lineHeight: 1.35 }}>
          <div>1등이 고르고,</div>
          <div>꼴찌가 쏩니다</div>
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

/** 가게 쪽의 그림. 간판 옆에 AI마다 부른 횟수를 바를 정 자로 적는다. */
export async function shopCard(region: Region, menu: Menu, shop: Shop) {
  const picture = await pictures()
  const { lines, size } = signLines(shop.sign)
  const [color, on] = TIER[shop.tier]!
  const asked = shop.asked * modelsInOrder.length
  return new ImageResponse(
    <div style={{ ...row, position: 'relative', width: '100%', height: '100%', color: CREAM, background: WOOL, fontFamily: 'jua' }}>
      <Trim style={{ top: 0 }} />
      <Trim style={{ bottom: 0 }} />
      <div style={{ ...column, position: 'absolute', left: 60, top: 76, width: 500, height: 370, background: '#fffaf0', border: `7px solid ${INK}` }}>
        <div style={{ ...row, height: 54, borderBottom: `6px solid ${INK}` }}>
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} style={{ width: 486 / 9, height: 48, background: i % 2 ? CREAM : color }} />
          ))}
        </div>
        <div
          style={{
            ...column,
            flex: 1,
            alignItems: 'center',
            justifyContent: 'center',
            color: INK,
            fontFamily: signFace(shop.sign) === 'plex' ? 'do' : signFace(shop.sign),
            fontSize: Math.min(size * 430, 196 / lines.length),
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
            height: 72,
            alignItems: 'center',
            justifyContent: 'center',
            color: on,
            background: color,
            borderTop: `6px solid ${INK}`,
            fontSize: 44,
          }}
        >
          {won(shop.price)}
        </div>
      </div>
      <div style={{ ...column, position: 'absolute', left: 60, top: 470 }}>
        <div style={{ fontSize: 40, lineHeight: 1.25 }}>{`${region.nick} ${menu === 'coffee' ? '카페' : kindOf(shop)}`}</div>
        <div style={{ color: '#ffd766', fontSize: 34, lineHeight: 1.3 }}>{`${asked}번 물어 ${shop.times}번 나온 집`}</div>
      </div>
      <div style={{ ...column, position: 'absolute', left: 620, top: 76, width: 522, color: INK, background: '#fbf2d9', border: `7px solid ${INK}` }}>
        {modelsInOrder.map((m, i) => {
          const n = shop.hits[shop.ais.indexOf(m)] ?? 0
          return (
            <div
              key={m}
              style={{
                ...row,
                alignItems: 'center',
                height: 74,
                padding: '0 16px',
                borderTop: i === 0 ? 'none' : `3px solid ${INK}`,
                opacity: n === 0 ? 0.45 : 1,
              }}
            >
              <img src={picture(faceOf(m).can)} width={62} height={62} alt="" />
              <div style={{ width: 180, marginLeft: 8, fontSize: 28 }}>{faceOf(m).short}</div>
              <svg width={4 * TALLY.step * 1.7} height={TALLY.height * 1.7} viewBox={`0 0 ${4 * TALLY.step} ${TALLY.height}`}>
                {strokesOf(n).map((d) => (
                  <path key={d} d={d} fill="none" stroke={RED} strokeWidth={2.6} strokeLinecap="round" />
                ))}
              </svg>
              <div style={{ marginLeft: 'auto', fontSize: 30 }}>{`${n}번`}</div>
            </div>
          )
        })}
      </div>
      <div style={{ position: 'absolute', right: 60, bottom: 46, color: '#d5e2d0', fontFamily: 'do', fontSize: 26 }}>
        {`먹자판. 출처: GenRank.com, ${weekText(archive.week)} 측정`}
      </div>
    </div>,
    { ...shareSize, fonts: fonts() },
  )
}

/** 질문 쪽의 그림. 만두가 묻고, 통조림마다 맨 먼저 댄 집을 말한다. */
export async function askCard(slug: string, menu: Menu) {
  const picture = await pictures()
  const region = regionOf(slug) ?? regionOf(HOME_REGION)!
  const { firsts } = archive.weeks[region.slug]![menu].at(-1)!
  return new ImageResponse(
    <div style={{ ...row, position: 'relative', width: '100%', height: '100%', color: CREAM, background: WOOL, fontFamily: 'jua' }}>
      <Trim style={{ top: 0 }} />
      <Trim style={{ bottom: 0 }} />
      <div
        style={{
          ...column,
          position: 'absolute',
          left: 60,
          top: 84,
          width: 470,
          padding: '26px 30px 30px',
          color: INK,
          background: '#ffd766',
          border: `7px solid ${INK}`,
          borderRadius: 34,
          fontSize: 78,
          lineHeight: 1.16,
          letterSpacing: '-0.03em',
        }}
      >
        <div>{`“${region.nick}`}</div>
        <div>{menu === 'bap' ? '맛집' : '카페'}</div>
        <div>추천해 줘”</div>
      </div>
      <img src={picture('mandu')} width={170} height={170} alt="" style={{ position: 'absolute', left: 70, top: 418 }} />
      <div style={{ ...column, position: 'absolute', left: 258, top: 456, fontSize: 40, lineHeight: 1.28 }}>
        <div>{`AI ${native(firsts.length)} 곳이`}</div>
        <div style={{ color: '#ffd766' }}>맨 먼저 댄 집</div>
      </div>
      <div style={{ ...column, position: 'absolute', left: 590, top: 76, width: 552, color: INK, background: '#fbf2d9', border: `7px solid ${INK}` }}>
        {modelsInOrder
          .flatMap((m) => firsts.filter((f) => f.ai === m))
          .map((f, i) => (
            <div key={f.ai} style={{ ...row, alignItems: 'center', height: 74, padding: '0 18px', borderTop: i === 0 ? 'none' : `3px solid ${INK}` }}>
              <img src={picture(faceOf(f.ai).can)} width={62} height={62} alt="" />
              <div style={{ width: 176, marginLeft: 8, color: '#6b4f36', fontSize: 26 }}>{faceOf(f.ai).short}</div>
              <div style={{ fontSize: f.sign.length > 8 ? 28 : 38 }}>{f.sign}</div>
            </div>
          ))}
      </div>
      <div style={{ position: 'absolute', right: 60, bottom: 46, color: '#d5e2d0', fontFamily: 'do', fontSize: 26 }}>
        {`먹자판. 출처: GenRank.com, ${weekText(archive.week)} 측정`}
      </div>
    </div>,
    { ...shareSize, fonts: fonts() },
  )
}

/** 먹자신문의 1면 머리기사를 옮긴 그림 */
export function newsCard() {
  const { sway } = storiesOf(archive)
  return new ImageResponse(
    <div style={{ ...column, width: '100%', height: '100%', padding: '40px 60px', color: INK, background: '#f1e8d2', fontFamily: 'jua' }}>
      <div style={{ ...row, alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 14, borderBottom: `6px solid ${INK}` }}>
        <div style={{ color: RED, fontFamily: 'yeon', fontSize: 92, lineHeight: 1 }}>먹자신문</div>
        <div style={{ ...column, alignItems: 'flex-end', fontSize: 25, lineHeight: 1.35 }}>
          <div>{`${weekText(archive.week)} 측정`}</div>
          <div>출처: GenRank.com</div>
        </div>
      </div>
      <div style={{ ...column, marginTop: 24, fontSize: 62, lineHeight: 1.18, letterSpacing: '-0.02em' }}>
        <div>같은 AI에게 네 번 물었더니,</div>
        <div>{`네 번 다 같은 밥집은 ${percent(sway.kept, sway.asked)}`}</div>
      </div>
      <div style={{ ...column, marginTop: 20 }}>
        <div style={{ marginBottom: 6, color: '#6b4f36', fontFamily: 'do', fontSize: 25 }}>네 번 다 같은 밥집을 맨 먼저 댄 동네</div>
        {modelsInOrder.map((m) => {
          const { asked, kept } = sway.by[m] ?? { asked: 0, kept: 0 }
          return (
            <div key={m} style={{ ...row, alignItems: 'center', height: 42, fontSize: 25 }}>
              <div style={{ width: 180 }}>{faceOf(m).short}</div>
              <div style={{ ...row, width: 640, height: 25, background: '#ddcfab' }}>
                <div style={{ width: asked === 0 ? 0 : (kept / asked) * 640, height: 25, background: RED }} />
              </div>
              <div style={{ marginLeft: 14 }}>{`${asked}곳 중 ${kept}곳`}</div>
            </div>
          )
        })}
      </div>
    </div>,
    { ...shareSize, fonts: fonts() },
  )
}
