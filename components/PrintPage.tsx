import Link from 'next/link'
import { encode } from 'uqr'
import type { Menu } from '@/lib/board/pool'
import { boardPath } from '@/lib/links'
import type { Region } from '@/lib/regions'
import { modelsInOrder, poolsOf } from '@/lib/server/boards'
import { SITE } from '@/lib/site'
import { Footer } from './Footer'
import { Logo } from './Header'
import styles from './PrintPage.module.css'
import { Sheets } from './print/Sheets'

/** QR의 검은 칸을 한 줄의 path로 잇는다. */
function qrOf(text: string) {
  const { data, size } = encode(text, { border: 0 })
  return { size, path: data.flatMap((row, y) => row.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join('') }
}

export async function PrintPage({ region, menu }: { region: Region; menu: Menu }) {
  const { week, pools } = (await poolsOf(region.slug))!
  const address = `${SITE}${boardPath(region.slug, menu)}`
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Logo small />
        <h1>
          {region.nick} {menu === 'bap' ? '맛집' : '카페'} 보드게임, A4 다섯 장으로 뽑기
        </h1>
        <p>
          판, 땅문서, AI 주사위, 말과 각서, 돈이 한 장씩 나옵니다. 주사위에는 눈 대신 AI마다 댄 집이 적혀 있습니다. 배율은 실제 크기(100%)로 두고, 말과 주사위는
          두꺼운 종이에 뽑으면 튼튼합니다.
        </p>
        <p>
          휴대폰으로 하려면 <Link href={boardPath(region.slug, menu)}>{region.nick} 판으로 가기</Link>
        </p>
      </header>
      <div className={styles.body}>
        <Sheets
          region={{ slug: region.slug, nick: region.nick }}
          menu={menu}
          week={week}
          shops={pools[menu]}
          models={modelsInOrder}
          address={address}
          qr={qrOf(address)}
        />
      </div>
      <div className={styles.foot}>
        <Footer week={week} region={region.slug} menu={menu} />
      </div>
    </main>
  )
}
