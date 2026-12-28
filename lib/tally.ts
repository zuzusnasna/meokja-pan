/** 바를 정(正) 자의 다섯 획. 한 칸은 가로 20, 세로 20이다. */
const STROKES = [
  [2, 3, 'h16'],
  [10, 3, 'v14'],
  [10, 10, 'h7'],
  [4.5, 9, 'v8'],
  [1, 17, 'h18'],
] as const

export const TALLY = { width: 20, height: 20, step: 24 }

/** 횟수를 바를 정 자로 적는 획. 다섯 번마다 옆 칸으로 넘어간다. */
export const strokesOf = (n: number): string[] =>
  Array.from({ length: n }, (_, i) => {
    const [x, y, to] = STROKES[i % 5]!
    return `M${x + Math.floor(i / 5) * TALLY.step} ${y}${to}`
  })
