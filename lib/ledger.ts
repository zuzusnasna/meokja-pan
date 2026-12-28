import { josa } from './format.ts'
import type { Treat } from './store.ts'

const monthOf = (at: number) => new Date(at).getFullYear() * 12 + new Date(at).getMonth()

/** 이번 달에 누가 몇 번 쐈는지 한 줄로 적는다. */
export function paidText(treats: Treat[], now: number): string {
  const paid = new Map<string, number>()
  for (const t of treats) if (t.payer && monthOf(t.at) === monthOf(now)) paid.set(t.payer, (paid.get(t.payer) ?? 0) + 1)
  if (paid.size === 0) return '이번 달에는 아직 쏜 사람이 없습니다.'
  const top = [...paid].sort((a, b) => b[1] - a[1])
  return `이번 달에는 ${top.map(([name, n]) => `${josa(name, '이/가')} ${n}번`).join(', ')} 쐈습니다.`
}
