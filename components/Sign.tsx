import { signFace, signLines } from '@/lib/board/sign'
import styles from './Sign.module.css'

/** 간판 글자. 부모가 정한 --w(칸 너비)와 --h(간판 높이)를 넘지 않는 크기로 적는다. wide면 되도록 한 줄에 적는다. */
export function Sign({ text, wide = false }: { text: string; wide?: boolean }) {
  const { lines, size } = signLines(text, wide)
  return (
    <span
      data-sign=""
      className={`${styles.sign} ${styles[signFace(text)]}`}
      style={{ fontSize: `min(calc(var(--w) * ${size.toFixed(3)}), calc(var(--h) / ${(lines.length * 1.04).toFixed(2)}))` }}
    >
      {lines.map((l, i) => (
        <span key={i}>{i < lines.length - 1 && /\s/.test(text) ? `${l} ` : l}</span>
      ))}
    </span>
  )
}
