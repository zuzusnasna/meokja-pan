import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { ImageResponse } from 'next/og'
import type { CSSProperties, ReactElement } from 'react'
import { Figure, type FigureKind } from '../../components/Figure.tsx'
import { Stack, stackHeight, unitOf } from '../../components/Money.tsx'
import type { Menu, Shop } from '../board/pool.ts'
import { signFace, signLines } from '../board/sign.ts'
import { faceOf } from '../ais.ts'
import { dayText } from '../day.ts'
import { josa, native, weekText, won } from '../format.ts'
import { assetsOf } from '../game/engine.ts'
import { topPayers } from '../game/league.ts'
import { matchOf } from '../game/match.ts'
import { CREAM, INK, RED, STREET, WOOL } from '../palette.ts'
import type { Region } from '../regions.ts'
import { HOME_REGION } from '../site.ts'
import { squares, squaresBox } from '../squares.ts'
import { strokesOf, TALLY } from '../tally.ts'
import { archive, modelsInOrder, regionOf } from './boards.ts'
import { seasonOf } from './league.ts'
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
async function drawings() {
  const { renderToStaticMarkup } = await import('react-dom/server')
  const drawing = (svg: ReactElement) =>
    `data:image/svg+xml;base64,${Buffer.from(renderToStaticMarkup(svg).replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"')).toString('base64')}`
  return { drawing, can: (kind: FigureKind) => drawing(<Figure kind={kind} />) }
}
const pictures = async () => (await drawings()).can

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

/** 날마다 바뀌는 그림. 주소에 날짜가 있어도 한 시간 넘게 붙들고 있지 않게 한다 */
const daily = { 'cache-control': 'public, max-age=3600, s-maxage=3600' }

/** 대국 쪽의 그림. 통조림 여섯이 번 만큼 쌓은 돈다발 위에 서고, 쏘는 AI는 넘어져 있다. */
export async function matchCard(slug: string, menu: Menu, day: string) {
  const { can, drawing } = await drawings()
  const region = regionOf(slug) ?? regionOf(HOME_REGION)!
  const { game, ranking, winner, payer, shop } = matchOf(archive.pools[region.slug]![menu], modelsInOrder, { region: region.slug, day, menu })
  const worth = (s: number) => (game.players[s]!.out ? 0 : assetsOf(game, s))
  const unit = unitOf(worth(winner))
  const name = (s: number) => game.seats[s]!.name
  const goal = game.board.shops[shop]!.sign
  // 1등의 돈다발이 그림 높이에 맞게 전체를 줄인다
  const wide = Math.min(92, (64 * 230) / stackHeight(Math.round(worth(winner) / unit)))
  return new ImageResponse(
    <div style={{ ...row, position: 'relative', width: '100%', height: '100%', color: CREAM, background: WOOL, fontFamily: 'jua' }}>
      <Trim style={{ top: 0 }} />
      <Trim style={{ bottom: 0 }} />
      <div style={{ ...column, position: 'absolute', left: 240, top: 66, letterSpacing: '-0.03em' }}>
        <div style={{ fontSize: 42, lineHeight: 1.3 }}>{`${dayText(day)} ${region.nick} ${menu === 'bap' ? '밥판' : '커피판'} AI 대국`}</div>
        <div style={{ color: '#ffd766', fontSize: 104, lineHeight: 1.14 }}>{`${josa(name(payer), '이/가')} 쏩니다`}</div>
      </div>
      <div style={{ ...row, position: 'absolute', left: 40, right: 40, bottom: 78, height: 420, alignItems: 'flex-end' }}>
        {ranking.map((s) => {
          const n = Math.round(worth(s) / unit)
          const size = s === winner ? 128 : 108
          return (
            <div key={s} style={{ ...column, width: 1120 / 6, alignItems: 'center' }}>
              <img
                src={can(game.seats[s]!.piece as FigureKind)}
                width={size}
                height={size}
                alt=""
                style={{ marginBottom: s === payer ? -22 : -16, ...(s === payer && { transform: 'rotate(84deg)' }) }}
              />
              {n > 0 && <img src={drawing(<Stack n={n} name={name(s)} gold={s === winner} />)} width={wide} height={(wide / 64) * stackHeight(n)} alt="" />}
              <div style={{ marginTop: 10, color: s === winner ? '#ffd766' : s === payer ? '#ffb9a6' : CREAM, fontSize: 27, lineHeight: 1.2 }}>
                {`${name(s)}`}
              </div>
              <div style={{ fontFamily: 'do', fontSize: 26, lineHeight: 1.2 }}>{n > 0 ? `${Math.round(worth(s) / 10_000)}만원` : '파산'}</div>
            </div>
          )
        })}
      </div>
      <div
        style={{
          ...row,
          position: 'absolute',
          left: 60,
          right: 60,
          bottom: 38,
          justifyContent: 'space-between',
          color: '#d5e2d0',
          fontFamily: 'do',
          fontSize: 27,
        }}
      >
        <div>{`1등 ${josa(name(winner), '이/가')} 고른 집 ${goal}`}</div>
        <div>먹자판. 출처: GenRank.com</div>
      </div>
    </div>,
    { ...shareSize, fonts: fonts(), headers: daily },
  )
}

/** 전국 리그의 그림. AI마다 몇 번 이기고 몇 번 쐈는지 막대로 견준다. */
export async function leagueCard() {
  const { can } = await drawings()
  const { days, results, table } = seasonOf()
  const most = Math.max(...table.flatMap((t) => [t.wins, t.pays]))
  return new ImageResponse(
    <div style={{ ...row, position: 'relative', width: '100%', height: '100%', color: INK, background: '#fbf2d9', fontFamily: 'jua' }}>
      <Trim style={{ top: 0 }} />
      <Trim style={{ bottom: 0 }} />
      <div style={{ ...column, position: 'absolute', left: 60, top: 54, letterSpacing: '-0.03em' }}>
        <div style={{ color: '#6b4f36', fontSize: 34, lineHeight: 1.35 }}>
          {`AI 밥값 리그, 동네 ${results.length / days.length}곳에서 ${days.length}일 동안 ${results.length}판`}
        </div>
        <div style={{ ...row, fontSize: 66, lineHeight: 1.2 }}>
          <div style={{ marginRight: 16, color: RED }}>{josa(topPayers(table), '이/가')}</div>
          <div>가장 많이 쐈습니다</div>
        </div>
      </div>
      <div style={{ ...column, position: 'absolute', left: 60, top: 206, width: 1080 }}>
        {table.map((t) => (
          <div key={t.ai} style={{ ...row, alignItems: 'center', height: 56, fontSize: 28 }}>
            <img src={can(faceOf(t.ai).can)} width={52} height={52} alt="" />
            <div style={{ width: 178, marginLeft: 10 }}>{faceOf(t.ai).short}</div>
            {[
              { n: t.wins, text: `1등 ${t.wins}번`, color: RED },
              { n: t.pays, text: `쏨 ${t.pays}번`, color: INK },
            ].map(({ n, text, color }) => (
              <div key={text} style={{ ...row, width: 420, alignItems: 'center' }}>
                <div style={{ width: (n / most) * 270, height: 24, background: color }} />
                <div style={{ marginLeft: 12, color }}>{text}</div>
              </div>
            ))}
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 60, bottom: 42, color: '#6b4f36', fontFamily: 'do', fontSize: 26 }}>
        {`먹자판. 출처: GenRank.com, ${weekText(archive.week)} 측정`}
      </div>
    </div>,
    { ...shareSize, fonts: fonts(), headers: daily },
  )
}

/** 먹자신문의 1면 머리기사를 옮긴 그림. 물은 횟수만큼 네모를 놓고, 같은 집을 댄 때만 붉게 칠한다. */
export async function newsCard() {
  const { can, drawing } = await drawings()
  const { kin } = storiesOf(archive, modelsInOrder)
  const [apart] = kin
  return new ImageResponse(
    <div style={{ ...column, width: '100%', height: '100%', padding: '38px 60px', color: INK, background: '#f1e8d2', fontFamily: 'jua' }}>
      <div style={{ ...row, alignItems: 'flex-end', justifyContent: 'space-between', paddingBottom: 12, borderBottom: `6px solid ${INK}` }}>
        <div style={{ color: RED, fontFamily: 'yeon', fontSize: 80, lineHeight: 1 }}>먹자신문</div>
        <div style={{ ...column, alignItems: 'flex-end', fontSize: 25, lineHeight: 1.35 }}>
          <div>{`${weekText(archive.week)} 측정`}</div>
          <div>출처: GenRank.com</div>
        </div>
      </div>
      {apart && (
        <div style={{ ...column, marginTop: 20, fontSize: 58, lineHeight: 1.2, letterSpacing: '-0.02em' }}>
          <div>{`${faceOf(apart.a).maker}의 두 AI가 같은 밥집을 먼저 댄 건`}</div>
          <div style={{ color: RED }}>{`${apart.asked}번 가운데 ${apart.same}번`}</div>
        </div>
      )}
      <div style={{ ...row, marginTop: 24, justifyContent: 'space-between' }}>
        {kin.slice(0, 2).map(({ a, b, asked, same }) => {
          const { width, height } = squaresBox(asked)
          return (
            <div key={a + b} style={{ ...column, width: 516 }}>
              <div style={{ ...row, alignItems: 'center', height: 84, fontSize: 27 }}>
                <img src={can(faceOf(a).can)} width={84} height={84} alt="" />
                <img src={can(faceOf(b).can)} width={84} height={84} alt="" style={{ marginLeft: -16, marginRight: 12 }} />
                <div>{`${josa(faceOf(a).short, '과/와')} ${faceOf(b).short}, ${same}번`}</div>
              </div>
              <img
                src={drawing(
                  <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height}>
                    <path d={squares(0, same)} fill={RED} stroke={RED} />
                    <path d={squares(same, asked)} fill="#fffaf0" stroke="#b89a63" strokeWidth={1.2} />
                  </svg>,
                )}
                width={516}
                height={(516 / width) * height}
                alt=""
                style={{ marginTop: 8 }}
              />
            </div>
          )
        })}
      </div>
    </div>,
    { ...shareSize, fonts: fonts() },
  )
}
