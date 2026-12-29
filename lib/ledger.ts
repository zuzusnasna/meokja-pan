import { josa } from './format.ts'
import type { Treat } from './store.ts'
import type { Visit } from './visits.ts'

const monthOf = (at: number) => new Date(at).getFullYear() * 12 + new Date(at).getMonth()

/** 이번 달에 누가 몇 번 걸렸는지 한 줄로 적는다. 안 갔다고 한 밥은 빼고 센다. */
export function paidText(treats: Treat[], now: number): string {
  const paid = new Map<string, number>()
  for (const t of treats) if (t.payer && !t.skipped && monthOf(t.at) === monthOf(now)) paid.set(t.payer, (paid.get(t.payer) ?? 0) + 1)
  if (paid.size === 0) return '이번 달에는 아직 걸린 사람이 없습니다.'
  const top = [...paid].sort((a, b) => b[1] - a[1])
  return `이번 달에는 ${top.map(([name, n]) => `${josa(name, '이/가')} ${n}번`).join(', ')} 걸렸습니다.`
}

/** 각서 하나가 어떻게 되었는지. 각서를 쓴 뒤에 다녀왔다고 찍었으면 쏜 것이다. */
export function stateOf(t: Treat, visits: Visit[]): string {
  if (t.skipped) return '안 감'
  const paid = visits.some((v) => v.region === t.region && v.slug === t.slug && v.at >= t.at)
  if (!t.payer) return paid ? '혼자 감' : '혼자 갈 집'
  return `${josa(t.payer, '이/가')} ${paid ? '쏨' : '쏠 차례'}`
}

/** 지난번에 쏜 사람. 다음 판에서는 이 사람이 맨 먼저 묻는다. */
export const lastPayer = (treats: Treat[]) => treats.findLast((t) => t.payer !== null && !t.skipped)?.payer ?? null
