import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs, PageHead, SectionHead } from '@/components/Common'
import { ProductTable } from '@/components/Software'
import { Story } from '@/components/Story'
import type { SoftwareCategory } from '@/payload-types'
import { formatDay } from '@/lib/dates'
import { findArticles, findOneBySlug, getComparisons, getProducts } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600

// Rendered on first request, then cached and revalidated (ISR).
export async function generateStaticParams() {
  return []
}

type Params = { category: string }

async function load(slug: string) {
  const category = await findOneBySlug<SoftwareCategory>('software-categories', slug)
  if (!category) return null
  const [comparisons, products, guides] = await Promise.all([
    getComparisons({ category: { equals: category.id } }),
    getProducts({ categories: { contains: category.id } }),
    findArticles({ where: { softwareCategories: { contains: category.id } }, limit: 12 }),
  ])
  if (!comparisons.length && !products.length && !guides.docs.length) return null
  return { category, comparisons, products, guides: guides.docs }
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const data = await load((await params).category)
  if (!data) return {}
  return buildMetadata({
    title:
      data.category.seo?.title ||
      `${data.category.name} software: guides, comparisons and profiles`,
    description: data.category.description,
    path: data.category.path || `/software/${data.category.slug}`,
    seo: data.category.seo,
  })
}

export default async function SoftwareCategoryPage({ params }: { params: Promise<Params> }) {
  const data = await load((await params).category)
  if (!data) notFound()
  const { category, comparisons, products, guides } = data

  return (
    <>
      <PageHead title={`${category.name} software`} lede={category.description} image={category.image}>
        <Breadcrumbs
          items={[
            { name: 'Software comparisons', path: '/software' },
            { name: category.name, path: category.path || `/software/${category.slug}` },
          ]}
        />
      </PageHead>
      <div className="container listing listing--with-aside">
        <div style={{ display: 'grid', gap: '3rem' }}>
          {guides.length ? (
            <section aria-labelledby="cat-guides">
              <SectionHead id="cat-guides" title="Guides" />
              {guides.map((a) => (
                <Story key={a.id} article={a} variant="row" showStandfirst />
              ))}
            </section>
          ) : null}
          {comparisons.length ? (
            <section aria-labelledby="cat-comparisons">
              <SectionHead id="cat-comparisons" title="Comparisons" />
              {comparisons.map((c) => (
                <article key={c.id} className="story story--compact">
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
            </section>
          ) : null}
          {products.length ? (
            <section aria-labelledby="cat-products">
              <SectionHead
                id="cat-products"
                title="Product profiles"
                description="Listed alphabetically. Order never reflects payment or preference."
              />
              <ProductTable products={products} />
            </section>
          ) : null}
        </div>
        <aside className="article-aside" aria-label="Evaluation criteria">
          {category.evaluationCriteria?.length ? (
            <div className="aside-box">
              <h2>What to weigh</h2>
              <ul className="link-list">
                {category.evaluationCriteria.map((c) => (
                  <li key={c.id ?? c.criterion}>
                    <span className="link-list__item">
                      <strong style={{ display: 'block', color: 'var(--ink)' }}>
                        {c.criterion}
                      </strong>
                      {c.whyItMatters}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </>
  )
}
