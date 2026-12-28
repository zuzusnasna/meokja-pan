import Link from 'next/link'
import { faceOf } from '@/lib/ais'
import type { Corner } from '@/lib/board/deal'
import { josa, native, weekText, won } from '@/lib/format'
import { MAX_STAMPS, ROUNDS, tollAt } from '@/lib/game/engine'
import { boardPath, GENRANK, LEAGUE, matchPath, shopPage } from '@/lib/links'
import type { Trouble } from '@/lib/notice'
import { archive, modelsInOrder, regionOf, regions } from '@/lib/server/boards'
import { HOME_REGION } from '@/lib/site'
import { CORNERS, CornerArt } from './Board'
import { priceSum, Signboard } from './Deed'
import { Figure } from './Figure'
import { Footer } from './Footer'
import { Logo } from './Header'
import styles from './RuleBook.module.css'
import { NoticeCard } from './Source'

const SPOTS: Record<Corner, string> = {
  start: '지날 때마다 월급을 받습니다. 월급은 그 판 판돈의 5분의 1입니다.',
  wait: '이름난 집은 줄을 섭니다. 다음 차례를 한 번 쉽니다.',
  party: '회식비를 걷습니다. 모두에게서 조금씩 받습니다.',
  taxi: '가고 싶은 칸을 골라 바로 갑니다.',
}

/** 화면에 나올 수 있는 알림. 놀이 화면에서 쓰는 것과 같은 것을 그대로 보여 준다. */
const NOTICES: Trouble[] = ['slow', 'late', 'offline', 'down', 'limit', 'early', 'few']

export function RuleBook() {
  const home = regionOf(HOME_REGION)!
  const shop = archive.pools[HOME_REGION]!.bap.at(-1)!
  return (
    <main className={styles.page}>
      <header className={styles.top}>
        <Logo small />
        <Link href="/">한 판 하러 가기</Link>
      </header>
      <article className={styles.paper}>
        <h1>놀이 설명서</h1>
        <p className={styles.lead}>둘이든 넷이든 휴대폰 하나로 합니다. 한 판이 끝나면 누가 쏠지와 어디로 갈지가 정해집니다.</p>

        <section>
          <h2>노는 순서</h2>
          <ol className={styles.steps}>
            <li>그 판 땅값 평균의 두 배를 판돈으로 받습니다. 늦게 두는 자리는 살 집이 줄어드는 만큼 1만원씩 더 받습니다.</li>
            <li>주사위 두 개를 굴려 나온 만큼 갑니다. 같은 눈이 나오면 두 번까지 더 굴립니다.</li>
            <li>빈 가게에 서면 땅값을 내고 살 수 있습니다. 남의 가게에 서면 밥값을 냅니다.</li>
            <li>내 가게에 다시 서면 단골 도장을 받습니다. 도장이 늘면 밥값도 오릅니다.</li>
            <li>돈이 모자라면 싼 가게부터 반값에 되팔고, 그래도 모자라면 파산합니다.</li>
            <li>{ROUNDS}라운드가 끝나면 돈과 가진 가게의 땅값을 더해 등수를 매깁니다.</li>
            <li>1등은 자기 가게 가운데 오늘 갈 집을 고르고, 꼴찌는 밥값을 내겠다는 각서에 지장을 찍습니다.</li>
          </ol>
        </section>

        <section>
          <h2>모서리와 한마디</h2>
          <ul className={styles.spots}>
            {(Object.keys(SPOTS) as Corner[]).map((c) => (
              <li key={c}>
                <CornerArt kind={c} />
                <div>
                  <h3>{CORNERS[c].name}</h3>
                  <p>{SPOTS[c]}</p>
                </div>
              </li>
            ))}
            <li>
              <i aria-hidden="true">“</i>
              <div>
                <h3>한마디</h3>
                <p>카드를 뒤집습니다. AI가 어느 가게를 소개한 문장이 적혀 있고, 그 가게로 갑니다.</p>
              </div>
            </li>
          </ul>
        </section>

        <section>
          <h2>땅값과 밥값</h2>
          <div className={styles.price}>
            <Signboard shop={shop} />
            <div>
              <p className={styles.sum}>땅값 = 최근 4주 동안 부른 AI의 수 × 2만원 + 불린 횟수 × 1천원</p>
              <p>
                {josa(shop.sign, '은/는')} {priceSum(shop)}, 그래서 {won(shop.price)}입니다.{' '}
                <a href={shopPage(shop.slug)} target="_blank" rel="noreferrer">
                  GenRank.com에서 근거 보기
                </a>
              </p>
            </div>
          </div>
          <table className={styles.tolls}>
            <caption>{shop.sign}에 남이 섰을 때 받는 밥값</caption>
            <thead>
              <tr>
                <td />
                {Array.from({ length: MAX_STAMPS + 1 }, (_, n) => (
                  <th key={n} scope="col">
                    {n === 0 ? '도장 없음' : `도장 ${n}개`}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[false, true].map((side) => (
                <tr key={String(side)}>
                  <th scope="row">{side ? '같은 색 셋' : '한 집'}</th>
                  {Array.from({ length: MAX_STAMPS + 1 }, (_, n) => (
                    <td key={n}>{won(tollAt(shop, n, side))}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section>
          <h2>AI 자리</h2>
          <ul className={styles.cans}>
            {modelsInOrder.map((m) => (
              <li key={m}>
                <Figure kind={faceOf(m).can} />
                {faceOf(m).name}
              </li>
            ))}
          </ul>
          <p>
            빈자리에는 그 판의 가게를 많이 부른 AI부터 앉습니다. 규칙은 하나입니다. 실제 답변에서 자기가 부른 집만 삽니다. 부르지 않은 집은 돈이 남아도
            지나칩니다. 놀이를 하는 동안 AI를 새로 부르지는 않고, 측정해 둔 답변으로 정합니다.
          </p>
          <p>AI가 1등을 하면 가진 집 가운데 가장 비싼 집으로 갑니다. 밥값은 사람 가운데 꼴찌가 냅니다.</p>
        </section>

        <section>
          <h2>오늘의 AI 대국</h2>
          <p>
            날마다 0시에 AI {josa(native(modelsInOrder.length), '이/가')} 사람보다 먼저 오늘의 판을 한 번 둡니다. 규칙은 같습니다. 저마다 자기가 답변에서 부른
            집에만 돈을 겁니다. 1등이 갈 집을 고르고, 꼴찌는 밥값을 내겠다는 각서에 깡통 뚜껑을 찍습니다. 같은 날 같은 동네면 누가 열어도 같은 결과입니다.
          </p>
          <p>
            내일 쏠 AI를 하나 찍어 두면 다음 날 맞았는지 알려 줍니다. 차례마다 굴린 눈과 재산은 <Link href={matchPath(HOME_REGION, 'bap')}>기보</Link>에, 동네{' '}
            {regions.length}곳의 결과는 <Link href={LEAGUE}>AI 밥값 리그</Link>에 있습니다. 주사위는 먹자판이 굴립니다. AI가 직접 두는 것이 아니고, 이긴 AI의
            추천이 더 맛있다는 뜻도 아닙니다.
          </p>
        </section>

        <section>
          <h2>가게는 어디서 오나</h2>
          <p>
            <a href={GENRANK} target="_blank" rel="noreferrer">
              GenRank.com
            </a>
            은 매주 일요일에 같은 질문을 AI 여섯 곳에 하고 답을 공개합니다. 먹자판은 그 가운데 동네 식당과 카페 질문을 API로 받아 옵니다. 지금 판은{' '}
            {weekText(archive.week)} 측정으로 만들었습니다.
          </p>
          <ul className={styles.notes}>
            <li>지점 이름과 띄어쓰기가 달라도 같은 집이면 하나로 묶습니다. 체인점, 시장, 거리 이름은 뺍니다.</li>
            <li>동네마다 밥집 스무 곳, 카페 열여섯 곳을 땅값 순서로 네 골목에 나눕니다. 노랑 골목에는 AI 한 곳만 부른 집이 많습니다.</li>
            <li>
              판을 깔 때마다 골목마다 세 집씩 뽑습니다. 오늘의 판은 날마다 0시에 바뀌고, 같은 날이면 누구에게나 같은 판입니다. 인쇄판은 한 주 동안 같습니다.
            </li>
            <li>한마디 문장은 답변 원문에서 그대로 옮깁니다. 부정적이거나 확인되지 않은 정보가 든 문장은 쓰지 않습니다.</li>
          </ul>
        </section>

        <section id="notices">
          <h2>화면에 이런 말이 나오면</h2>
          <p>새 측정을 바로 받지 못해도 놀이는 멈추지 않습니다. 저장해 둔 판을 깔고, 무슨 일인지를 주사위 단추 아래에 적습니다.</p>
          <div className={styles.notices}>
            {NOTICES.map((t) => (
              <NoticeCard key={t} trouble={t} nick={home.nick} week={archive.week} />
            ))}
          </div>
        </section>

        <section>
          <h2>알아 두세요</h2>
          <ul className={styles.notes}>
            <li>땅값은 게임용 값입니다. 맛이나 품질의 순위가 아니고, GenRank.com이 매긴 점수도 아닙니다.</li>
            <li>AI의 말은 틀릴 수 있습니다. 문을 여는지, 값이 얼마인지는 가기 전에 지도에서 확인하세요.</li>
            <li>판에 오른 가게와 제휴하지 않았고, 광고를 받지 않습니다.</li>
            <li>이름, 발도장, 쏜 기록장은 이 브라우저에만 저장합니다. 로그인도 추적도 없습니다.</li>
          </ul>
        </section>

        <p className={styles.go}>
          <Link href={boardPath(home.slug, 'bap')}>{home.nick} 판에서 한 판</Link>
        </p>
      </article>
      <Footer week={archive.week} />
    </main>
  )
}
