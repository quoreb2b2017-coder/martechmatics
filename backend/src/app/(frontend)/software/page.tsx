import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs, PageHead, SectionHead } from '@/components/Common'
import { Story } from '@/components/Story'
import {
  findArticles,
  getComparisons,
  getProducts,
  getSiteSettings,
  getSoftwareCategories,
  getVendors,
} from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'
import { formatDay } from '@/lib/dates'

export const revalidate = 600

export const metadata: Metadata = buildMetadata({
  title: 'Marketing software comparisons, buying guides and vendor profiles',
  description:
    'Comparisons, buying guides, evaluation checklists and vendor profiles for marketing automation, CRM, ABM, intent data, CDPs and more.',
  path: '/software',
})

export default async function SoftwarePage() {
  const [categories, comparisons, guides, products, vendors] = await Promise.all([
    getSoftwareCategories(),
    getComparisons(undefined, 12),
    findArticles({ families: ['software'], limit: 12 }),
    getProducts(),
    getVendors(),
  ])

  const idOf = (v: unknown) =>
    v && typeof v === 'object' ? (v as { id: string }).id : (v as string)
  const coverage = (catId: string) => ({
    comparisons: comparisons.filter((c) => idOf(c.category) === catId).length,
    products: products.filter((p) => (p.categories ?? []).some((c) => idOf(c) === catId)).length,
    guides: guides.docs.filter((g) => (g.softwareCategories ?? []).some((c) => idOf(c) === catId))
      .length,
  })
  const activeCategories = categories
    .map((c) => ({ c, n: coverage(c.id) }))
    .filter(({ n }) => n.comparisons + n.products + n.guides > 0)

  return (
    <>
      <PageHead
        title="Software comparisons"
        image={(await getSiteSettings()).pageImages?.software}
        lede="Comparisons, buying guides and vendor profiles to help you evaluate marketing technology. Vendors cannot pay for placement or a better assessment."

        below={
          <>
            <nav className="filters" aria-label="Software categories">
              {activeCategories.map(({ c }) => (
                <Link key={c.id} href={c.path || `/software/${c.slug}`}>
                  {c.name}
                </Link>
              ))}
              <Link href="/how-we-evaluate-software">How we evaluate software</Link>
            </nav>
          </>
        }
      >
        <Breadcrumbs items={[{ name: 'Software comparisons', path: '/software' }]} />
      </PageHead>

      {comparisons.length ? (
        <section className="container band" aria-labelledby="sw-comparisons">
          <SectionHead id="sw-comparisons" title="Comparisons" />
          <div className="grid grid--3">
            {comparisons.map((c) => (
              <article key={c.id} className="story story--card">
                <span className="format-tag">Comparison</span>
                <h3 className="story__title">
                  <Link href={c.path || `/software/compare/${c.slug}`}>{c.title}</Link>
                </h3>
                <p className="story__standfirst">{c.standfirst}</p>
                {c.lastReviewedAt ? (
                  <p className="meta">
                    <span>Reviewed {formatDay(c.lastReviewedAt)}</span>
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </section>
      ) : null}

      {guides.docs.length ? (
        <section className="container band" aria-labelledby="sw-guides">
          <SectionHead
            id="sw-guides"
            title="Buying guides and checklists"
            description="What to weigh, what to ask vendors and how to run an evaluation, category by category."
          />
          <div className="grid grid--3">
            {guides.docs.map((a) => (
              <Story key={a.id} article={a} variant="card" />
            ))}
          </div>
        </section>
      ) : null}

      {activeCategories.length ? (
        <section className="band band--surface" aria-labelledby="sw-categories">
          <div className="container">
            <SectionHead id="sw-categories" title="Browse by category" />
            <div className="grid grid--3">
              {activeCategories.map(({ c, n }) => (
                <Link
                  key={c.id}
                  href={c.path || `/software/${c.slug}`}
                  className="stack-tile"
                  data-layer="orchestration"
                >
                  <strong>{c.name}</strong>
                  <span>
                    {[
                      n.guides ? `${n.guides} guide${n.guides > 1 ? 's' : ''}` : null,
                      n.comparisons
                        ? `${n.comparisons} comparison${n.comparisons > 1 ? 's' : ''}`
                        : null,
                      n.products
                        ? `${n.products} product profile${n.products > 1 ? 's' : ''}`
                        : null,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {vendors.length ? (
        <section className="container band" aria-labelledby="sw-vendors">
          <SectionHead id="sw-vendors" title="Vendor profiles" />
          <ul className="tag-list">
            {vendors.map((v) => (
              <li key={v.id}>
                <Link href={v.path || `/software/vendors/${v.slug}`}>{v.name}</Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="container band">
        <div className="aside-box" style={{ maxWidth: '48rem' }}>
          <h2>How this section works</h2>
          <p>
            Our assessments are based on vendor documentation, briefings and, where we say so,
            hands-on testing. Every fact about a vendor links to its source and shows when we last
            checked it. Some links earn us a commission; when they do, the page says so. That never
            changes what we write. <Link href="/how-we-evaluate-software">Read our method</Link>.
          </p>
        </div>
      </div>
    </>
  )
}
