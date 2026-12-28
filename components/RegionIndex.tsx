import Link from 'next/link'
import type { Menu } from '@/lib/board/pool'
import { boardPath } from '@/lib/links'
import { regions } from '@/lib/server/boards'
import { RegionFinder } from './RegionFinder'
import styles from './RegionIndex.module.css'

export function RegionIndex({ current, menu }: { current: string | null; menu: Menu }) {
  const groups = [...new Set(regions.map((r) => r.group))].map((name) => ({ name, list: regions.filter((r) => r.group === name) }))
  groups.sort((a, b) => b.list.length - a.list.length)
  return (
    <nav className={styles.band} aria-label="동네 고르기">
      <div className={styles.inner}>
        <h2>우리 동네 판은 여기 있습니다</h2>
        <RegionFinder places={regions.map(({ slug, nick, name, group, aliases }) => ({ slug, nick, name, group, aliases }))} menu={menu} />
        <dl>
          {groups.map((g) => (
            <div key={g.name} className={g.list.length > 3 ? styles.wide : ''}>
              <dt>{g.name}</dt>
              <dd>
                {g.list.map((r) => (
                  <Link key={r.slug} href={boardPath(r.slug, menu)} prefetch={false} aria-current={r.slug === current ? 'page' : undefined}>
                    {r.nick}
                  </Link>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </nav>
  )
}
