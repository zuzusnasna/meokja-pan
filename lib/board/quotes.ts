import { shopKey } from './names.ts'

/**
 * AI 답변 원문에서 가게 하나를 소개한 문장을 고른다.
 * 답변은 AI마다 모양이 다르다. 목록, 소제목, 들여 쓴 설명, 표를 모두 줄 단위로 읽는다.
 */
export interface Quote {
  text: string
  score: number
}

const MAX = 62
const MIN = 13

/** 맛, 재료, 분위기, 내력을 말하는 낱말. 많을수록 카드에 쓰기 좋은 문장이다. */
const TASTE =
  /맛|국물|육수|육즙|식감|바삭|쫄깃|쫀득|부드러|고소|구수|진한|깊은|담백|깔끔|시원|매콤|칼칼|달콤|새콤|불향|숯불|화덕|손맛|수제|직접|손으로|갓 |통째|두툼|푸짐|넉넉|정갈|신선|제철|노포|전통|\d+년|원조|대표|시그니처|인기|유명|이름난|소문|사랑받|단골|줄 서|웨이팅이|아늑|분위기|감성|한옥|정원|전망|뷰|향이|향긋|로스팅|핸드드립|디저트|케이크|빵/g

/** 카드에 옮기면 안 되는 말. 부정적이거나, 확실하지 않거나, 금방 바뀌는 정보다. */
const AVOID =
  /폐업|휴무|휴업|영업|운영\s?시간|브레이크|라스트\s?오더|주소|전화|확인|변동|바뀔|달라질|주의|비추|아쉽|아쉬|불친절|위생|논란|호불호|위험|어렵|힘들|없습니다|없어요|없는 편|부담스|혼잡|시끄|협소|좁은|좁아|추정|불확실|정확하|알 수 없|정보|출처|검색|링크|리뷰|후기|평점|별점|블로그|목록|소개되|소개됩|소개돼|거론|언급|꼽힙니다|단점|다만|하지만|비싼|비싸|비쌉|주차|발렛|예약|\d{1,2}:\d{2}|https?:|\.com|\.kr|먼저|추천 이유|아닙니다|않습니다|않아요|못합니다|품절|소진|순위|\d위|들입니다|주자|다녀|방문 전|참고|위 자료|★|표기|다이닝코드|캐치테이블|식신|알려\s?주|말씀|(?:로|길)\s?\d+|평가\)|기준\s?\d|자료 기준|디닝코드|망고플레이트|번지|\d+-\d+/

/** 앞 문장이 있어야 뜻이 통하는 말로 시작하면 카드 한 장에 홀로 적을 수 없다. */
const DANGLING = /^(?:같은\s|이 역시|역시\s|둘 다|이 외|그 외|그중|앞의\s|위의\s|반면)/

/** '○○은'으로 시작하는데 ○○이 음식이나 공간이 아니면 다른 가게 이야기일 수 있다. */
const SUBJECT = /^([^\s]{2,12})(?:은|는)\s/
const VERB_STEM = /(?:기|리|르|하|되|나|지|비|있|없|찾|주|내|먹|맞|받|에|에서|으로|라면|이면)$/
const FOOD_OR_ROOM =
  /(?:이곳|여기|집|곳|메뉴|국물|육수|고기|살|갈비|국수|면|면발|밥|찌개|탕|전골|볶음|구이|초밥|스시|회|카츠|가스|피자|파스타|스테이크|버거|빵|케이크|디저트|커피|라떼|원두|차|음식|요리|반찬|분위기|공간|매장|실내|내부|인테리어|좌석|자리|맛|소스|양념|장|짬뽕|탕수육|만두|떡볶이|냉면|우동|라멘|소바|정식|코스|세트|한상|상차림|식사|점심|저녁|건물|외관|정원|층|가게|식당|카페|재료|김치|족발|보쌈|수제비|순대|곱창|막창|닭|치킨|오리|장어|해물|조개|굴|게|새우|빙수|크림|티|음료|주스|에이드|와인|타르트|쿠키|스콘|도넛|크로플|브런치|샐러드|샌드위치|토스트|두부|나물|제육|불고기|육회|전|부침|튀김|치즈|식감|육즙|향|풍미|날|층고|창|뷰|전망)$/

/** 음식 이름처럼 보여도 서술어가 가게를 말하면 주어는 다른 가게다. '태능칼국수는 … 닭칼국수 맛집입니다' */
const HERE = /^(?:이곳|여기|매장|가게|식당|카페|공간|건물|실내|내부|분위기|인테리어)$/
const SAYS_SHOP =
  /(?:맛집|전문점|노포|식당|가게|명소|주점|카페|[는은인] 곳|\s집)(?:입니다|이에요|예요|이다|이며|으로)|[을를]\s(?:판매|제공|선보|내놓|취급|운영|파는)/

/** '특징:', '대표 메뉴.', '연남동 —' 같은 머리말. */
const LABEL = /^(?:[가-힣A-Za-z·/&\s]{1,12}\s*[:：.]|[^:：]{1,20}[:：]|[가-힣\s]{1,10}\s[—–-])\s+/

function cleanLine(line: string): string {
  return line
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\s*\((?:\s*\[[^\]]*\]\([^)]*\)[;,\s]*)+\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/\s*\[\d+(?:\s*,\s*\d+)*\]/g, '')
    .replace(/[*_`~]/g, '')
    .replace(/\p{Extended_Pictographic}\uFE0F?/gu, '')
    .replace(/\u00a0/g, ' ')
}

const bullet = (s: string) => s.replace(/^\s*(?:(?:[-•·▪◦>]|\d{1,2}[.)]|#{1,6})\s*)+/, '').trim()

/** 줄 맨 앞이 가게 이름이면 이름 뒤에 남은 말을 돌려준다. */
function afterName(line: string, keys: string[]): string | null {
  for (const key of keys) {
    let i = 0
    let k = 0
    const low = line.toLowerCase()
    while (i < low.length && k < key.length) {
      if (/[\s·.,'’&-]/.test(low[i]!)) i++
      else if (low[i] === key[k]) (i++, k++)
      else break
    }
    if (k === key.length) return line.slice(i)
  }
  return null
}

const keysOf = (name: string) => {
  const full = name.replace(/[\s·.,'’&()[\]-]/g, '').toLowerCase()
  return [...new Set([full, shopKey(name)])].filter((k) => k.length >= 2)
}

/** 이름 뒤에 붙은 지점, 괄호, 조사, 구분 기호를 걷어 낸다. */
function dropLead(rest: string): string {
  return rest
    .replace(/^\s*(?:\([^)]*\)|\[[^\]]*\])/, '')
    .replace(/^['"’”」』]\s*/, '')
    .replace(/^\s*[가-힣A-Za-z0-9]{0,8}(?:본점|직영점|점)(?=\s|[:：—–'’"”-]|은|는|$)/, '')
    .replace(/^\s*(?:\([^)]*\))/, '')
    .replace(/^['"’”」』]\s*/, '')
    .replace(/^(?:은|는|이|가)\s+/, '')
    .replace(/^\s*[·,]\s*/, '')
    .replace(/^\s*[:：—–-]+\s*/, '')
    .trim()
}

function balanced(s: string): boolean {
  const count = (re: RegExp) => (s.match(re) ?? []).length
  return count(/\(/g) === count(/\)/g) && count(/\[/g) === count(/\]/g) && count(/["“”]/g) % 2 === 0 && count(/‘/g) === count(/’/g)
}

/** 길면 '…며,' '…고,' 자리에서 자른다. 원문을 고쳐 쓰지 않고 말줄임표로 자른 것을 알린다. */
function fit(sentence: string): string | null {
  if (sentence.length <= MAX) return sentence
  const cuts = [...sentence.matchAll(/(?:며|고|해서|어서|아서),\s/g)].map((m) => m.index + m[0].length - 2)
  const cut = cuts.filter((i) => i >= 18 && i <= MAX - 4).pop()
  return cut ? `${sentence.slice(0, cut)}…` : null
}

function rate(raw: string, others: string[]): Quote | null {
  const text = raw
    .replace(/\s+/g, ' ')
    .replace(/^["'“‘]|["'”’]$/g, '')
    .trim()
  const short = fit(text)
  if (!short || short.length < MIN || AVOID.test(short) || DANGLING.test(short) || !balanced(short)) return null
  const squeezed = short.replace(/\s/g, '').toLowerCase()
  if (others.some((k) => squeezed.includes(k))) return null
  if (/^[\d~,.\s/|]/.test(short) && !/^\d+(?:년|시간|대째|가지)/.test(short)) return null
  if (/\s\/\s/.test(short)) return null
  const subject = SUBJECT.exec(short)?.[1]
  if (subject && !VERB_STEM.test(subject)) {
    if (!FOOD_OR_ROOM.test(subject)) return null
    if (!HERE.test(subject) && SAYS_SHOP.test(short.slice(subject.length))) return null
  }
  const prices = short.match(/\d{1,3}(?:,\d{3})+\s?원|\d+(?:만|천)\s?\d*(?:천)?\s?원/g)?.length ?? 0
  if (prices > 1) return null

  const words = new Set(short.match(TASTE) ?? [])
  const isSentence = /(?:다|요|죠|네)[.!]?$/.test(short) || short.endsWith('…')
  const isPhrase = /(?:집|곳|맛집|노포|명소|명가|맛|인기|특징|유명|전문점|카페)\.?$/.test(short)
  if (!isSentence && !isPhrase) return null
  if (words.size === 0 && !isSentence) return null

  let score = Math.min(words.size, 4) * 2 + (isSentence ? 3 : 0) - (words.size === 0 ? 4 : 0)
  if (short.length >= 18 && short.length <= 46) score += 2
  if (prices) score -= 2
  if (/^(?:이곳|이 집|여기|또한|그리고|특히)/.test(short)) score -= 1
  if (short.endsWith('…')) score -= 1
  return { text: short, score }
}

const sentences = (s: string) => s.split(/(?<=[다요죠임음됨함][.!])\s+|(?<=[.!?])\s+(?=[가-힣A-Z"“'‘])/)

/** 가게 이름으로 시작하는 줄부터 다음 가게나 소제목이 나오기 전까지가 그 가게 이야기다. */
export function bestQuote(answer: string, name: string, allNames: string[]): Quote | null {
  const mine = keysOf(name)
  const others = allNames
    .filter((n) => shopKey(n) !== shopKey(name))
    .map((n) => shopKey(n))
    .filter((k) => k.length >= 2 && !mine.some((m) => m.includes(k)))
  const otherKeys = allNames.filter((n) => shopKey(n) !== shopKey(name)).flatMap(keysOf)

  const found: Quote[] = []
  const consider = (text: string) => {
    for (const s of sentences(text)) {
      const plain = s.replace(LABEL, '').trim()
      const q = rate(plain, others)
      if (q) found.push(q)
    }
  }

  let inside = false
  let listed = false
  let gap = false
  let used = 0
  for (const rawLine of answer.split('\n')) {
    const line = cleanLine(rawLine)
    if (/^\s*\|/.test(line)) {
      inside = false
      const cells = line
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean)
      const at = cells.findIndex((c) => afterName(c, mine) !== null && dropLead(afterName(c, mine)!) === '')
      if (at >= 0) cells.forEach((c, i) => i !== at && consider(c))
      continue
    }
    const body = bullet(line)
    if (!body) {
      gap = true
      continue
    }
    const afterGap = gap
    gap = false
    const rest = afterName(body, mine)
    if (rest !== null) {
      inside = true
      listed = /^\s*(?:[-•*]|\d{1,2}[.)])\s/.test(rawLine)
      used = 0
      const tail = dropLead(rest)
      if (tail) consider(tail)
      continue
    }
    if (!inside) continue
    // 목록이 끝나고 들여 쓰지 않은 문단이 나오면 답변 전체의 맺음말이다.
    const closing = listed && afterGap && !/^(?:\s{2,}|\s*[-•*])/.test(rawLine)
    if (closing || /^\s*#{1,6}\s/.test(line) || /^-{3,}$/.test(line.trim()) || afterName(body, otherKeys) !== null) {
      inside = false
      continue
    }
    used += body.length
    if (used > 500) inside = false
    consider(body)
  }

  return found.reduce<Quote | null>((best, q) => (!best || q.score > best.score ? q : best), null)
}
