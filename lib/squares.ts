const COLUMNS = 30
const PITCH = 12

/** 네모 하나가 한 번이다. 한 줄에 서른 개씩, from번째부터 to번째 앞까지 놓은 그림의 길을 낸다. */
export const squares = (from: number, to: number) =>
  Array.from({ length: to - from }, (_, i) => from + i)
    .map((i) => `M${(i % COLUMNS) * PITCH + 1.5} ${Math.floor(i / COLUMNS) * PITCH + 1.5}h8v8h-8z`)
    .join('')

export const squaresBox = (total: number) => ({ width: COLUMNS * PITCH - 1, height: Math.ceil(total / COLUMNS) * PITCH - 1 })
