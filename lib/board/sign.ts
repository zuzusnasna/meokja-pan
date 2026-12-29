/** 간판 글자를 좁은 칸에 나눠 적는다. 낱말이 끊기는 자리를 먼저 찾고, 없으면 반으로 가른다. */
const TAILS =
  /(식당|회관|면옥|반점|분식|국밥|국수|칼국수|냉면|막국수|갈비|갈매기|떡볶이|곱창|막창|족발|보쌈|감자탕|감자국|해장국|순대국|순댓국|설렁탕|삼계탕|추어탕|부대찌개|콩나물국밥|돈까스|돈카츠|초밥|스시|횟집|주점|포차|이자카야|키친|다이닝|커피|커피하우스|카페|베이커리|제빵소|로스터스|로스터리|디저트|하우스|스토리|피자|파스타|레스토랑|비스트로|가든|한정식|밥상|정육점|양꼬치|훠궈|짬뽕|만두|김밥|라멘|우동|제면소|덮밥|샤브|한우|한상|이야기)$/

const width = (s: string) => [...s].reduce((w, c) => w + (/[가-힣ㄱ-ㆎ]/.test(c) ? 1 : c === ' ' ? 0.3 : /[A-Z&%@MW]/.test(c) ? 0.72 : 0.58), 0)

/** 줄을 바꿀 수 있는 자리와 어색한 정도 */
function breaks(sign: string): Map<number, number> {
  const at = new Map<number, number>()
  for (let i = 1; i < sign.length; i++) {
    if (sign[i] === ' ') continue
    if (sign[i - 1] === ' ') at.set(i, 0)
    else if (/[가-힣]/.test(sign[i]!) && /[가-힣]/.test(sign[i - 1]!)) at.set(i, 1.3)
  }
  let start = 0
  for (const word of sign.split(' ')) {
    for (let from = 1; from < word.length; from++) if (from >= 2 && TAILS.exec(word.slice(from))?.index === 0) at.set(start + from, 0.1)
    start += word.length + 1
  }
  return at
}

export interface SignText {
  lines: string[]
  /** 칸 너비를 1로 볼 때 글자 크기 */
  size: number
}

/** 칸은 세로가 길어 짧은 이름도 나누지만, 통에서 나온 쪽지(wide)는 옆으로 길어 되도록 한 줄에 적는다. */
export function signLines(sign: string, wide = false): SignText {
  const total = width(sign)
  if (wide && total <= 8) return { lines: [sign], size: Math.min(0.38, 0.94 / total) }
  const at = [...breaks(sign)]
  const cut = (...where: number[]) => [0, ...where].map((from, i) => sign.slice(from, where[i]).trim())
  const options: { lines: string[]; cost: number }[] = [{ lines: [sign], cost: total }]
  for (const [i, c1] of at) {
    options.push({ lines: cut(i), cost: Math.max(...cut(i).map(width)) + c1 + 0.9 })
    if (total > 8 && !wide) for (const [j, c2] of at) if (j > i) options.push({ lines: cut(i, j), cost: Math.max(...cut(i, j).map(width)) + c1 + c2 + 1.6 })
  }
  const { lines } = options.reduce((best, o) => (o.cost < best.cost ? o : best))
  const widest = Math.max(...lines.map(width))
  return { lines, size: Math.min(0.38, 0.94 / widest) }
}

const FACES = ['do', 'jua', 'yeon'] as const
export type SignFace = (typeof FACES)[number] | 'plex'
/** 간판 글꼴 셋에 없는 글자. 섞이면 어색해서 이런 이름은 본문 글꼴로 적는다. */
const MISSING = /[뇸듁딬똠륻릳맄븨빋쉡쉪슌쌰씅옫웻쯥퀜핔]/

/** 같은 가게는 언제나 같은 간판 글꼴이다. */
export function signFace(sign: string): SignFace {
  if (MISSING.test(sign)) return 'plex'
  let h = 7
  for (const c of sign) h = (h * 31 + c.codePointAt(0)!) >>> 0
  return FACES[h % FACES.length]!
}
