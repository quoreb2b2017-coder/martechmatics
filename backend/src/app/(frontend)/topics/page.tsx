import type { Metadata } from 'next'
import { Photo } from '@/components/Photo'
import Link from 'next/link'

import { Breadcrumbs, PageHead } from '@/components/Common'
import { StackMap } from '@/components/StackMap'
import { LAYERS, type LayerKey } from '@/lib/constants'
import { getCategories, getCategoryCounts, getSiteSettings } from '@/lib/queries'
import { mediaOf, mediaUrl } from '@/lib/docs'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600

export const metadata: Metadata = buildMetadata({
  title: 'All topics',
  description:
    'Every topic MartechMatics covers, organized by the layers of the marketing technology stack.',
  path: '/topics',
})

export default async function TopicsPage() {
  const [categories, counts, settings] = await Promise.all([
    getCategories(),
    getCategoryCounts(),
    getSiteSettings(),
  ])
  const pillars = categories.filter((c) => !c.parent && (counts.get(c.id) ?? 0) > 0)
  const childrenOf = (id: string) =>
    categories.filter(
      (c) =>
        (typeof c.parent === 'object' ? c.parent?.id : c.parent) === id &&
        (counts.get(c.id) ?? 0) > 0,
    )

  return (
    <>
      <PageHead
        title="All topics"
        image={settings.pageImages?.topics}
        lede="Our coverage is organized around the layers of a modern marketing stack. Each topic hub collects the news, analysis, guides and software coverage for it."
      >
        <Breadcrumbs items={[{ name: 'Topics', path: '/topics' }]} />
      </PageHead>
      <div className="container band">
        <StackMap />
      </div>
      <div className="container band">
        <div className="grid grid--3">
          {pillars.map((p) => {
            const subs = childrenOf(p.id)
            return (
              <section
                key={p.id}
                className="aside-box topic-card"
                data-layer={p.layer ?? 'strategy'}
                aria-labelledby={`topic-${p.id}`}
              >
                {mediaUrl(mediaOf(p.image), 'card') ? (
                  <Photo
                    className="topic-card__img"
                    src={mediaUrl(mediaOf(p.image), 'card')!}
                    alt=""
                    width={960}
                    height={600}
                    sizes="(min-width: 64rem) 400px, 100vw"
                  />
                ) : null}
                <p className="topic-label">{LAYERS[(p.layer ?? 'strategy') as LayerKey]?.label}</p>
                <h2 id={`topic-${p.id}`}>
                  <Link href={p.path || `/topics/${p.slug}`}>{p.name}</Link>
                </h2>
                <p className="meta">
                  <span>{p.description}</span>
                </p>
                {subs.length ? (
                  <ul className="link-list">
                    {subs.map((s) => (
                      <li key={s.id}>
                        <Link href={s.path || `/topics/${s.slug}`}>{s.name}</Link>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </section>
            )
          })}
        </div>
      </div>
    </>
  )
}
