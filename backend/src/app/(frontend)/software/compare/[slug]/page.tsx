import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/Common'
import { RichText } from '@/components/RichText'
import { Reviewed, VendorDisclosure } from '@/components/Software'
import type { Author, Comparison, Product, SoftwareCategory, Vendor } from '@/payload-types'
import { formatDay } from '@/lib/dates'
import { populated, populatedMany } from '@/lib/docs'
import { findOneBySlug } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'
import type { LexicalDoc } from '@/lib/text'

export const revalidate = 600

// Rendered on first request, then cached and revalidated (ISR).
export async function generateStaticParams() {
  return []
}

type Params = { slug: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const c = await findOneBySlug<Comparison>('comparisons', (await params).slug)
  if (!c) return {}
  return buildMetadata({
    title: c.title,
    description: c.standfirst,
    path: c.path || '/software',
    seo: c.seo,
    type: 'article',
    publishedTime: c.publishedAt,
    modifiedTime: c.lastReviewedAt,
  })
}

export default async function ComparisonPage({ params }: { params: Promise<Params> }) {
  const comparison = await findOneBySlug<Comparison>('comparisons', (await params).slug)
  if (!comparison) notFound()
  const products = populatedMany(comparison.products as Array<Product | number>)
  const vendors = products
    .map((p) => populated(p.vendor as Vendor | number))
    .filter((v): v is Vendor => !!v)
  const category = populated(comparison.category as SoftwareCategory | number)
  const authors = populatedMany(comparison.authors as Array<Author | number>)
  const reviewer = populated(comparison.reviewer as Author | number)
  const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : v)

  return (
    <article>
      <div className="container">
        <header className="article-head">
          <Breadcrumbs
            items={[
              { name: 'Software comparisons', path: '/software' },
              ...(category
                ? [{ name: category.name, path: category.path || `/software/${category.slug}` }]
                : []),
              { name: comparison.title, path: comparison.path || '/software' },
            ]}
          />
          <div className="label-row">
            <span className="format-tag">Comparison</span>
          </div>
          <h1>{comparison.title}</h1>
          <p className="standfirst">{comparison.standfirst}</p>
          <div className="byline">
            <div className="byline__names">
              By{' '}
              {authors.map((a, i) => (
                <span key={a.id}>
                  {i > 0 ? ' and ' : ''}
                  <Link href={a.path || `/authors/${a.slug}`}>{a.name}</Link>
                </span>
              ))}
              {reviewer ? (
                <span className="byline__credits">
                  {' '}
                  Reviewed by{' '}
                  <Link href={reviewer.path || `/authors/${reviewer.slug}`}>{reviewer.name}</Link>
                </span>
              ) : null}
            </div>
            <div className="byline__dates">
              {comparison.publishedAt ? (
                <span>Published {formatDay(comparison.publishedAt)}</span>
              ) : null}
              <Reviewed date={comparison.lastReviewedAt} />
            </div>
          </div>
        </header>
      </div>
      <div className="container" style={{ paddingBottom: '3rem' }}>
        <VendorDisclosure vendors={vendors} />
        <div className="notice" role="note">
          <strong>Method</strong>
          <p>
            {comparison.method === 'hands-on'
              ? 'Our team tested these products hands-on.'
              : 'Based on published documentation and vendor briefings. We did not test these products hands-on for this comparison.'}{' '}
            {comparison.methodNotes}{' '}
            <Link href="/how-we-evaluate-software">How we evaluate software</Link>
          </p>
        </div>

        {comparison.criteria?.length ? (
          <div className="table-scroll" style={{ marginBlock: '2rem' }}>
            <table className="compare-table">
              <caption className="visually-hidden">Side-by-side assessment</caption>
              <thead>
                <tr>
                  <th scope="col">Criterion</th>
                  {products.map((p) => (
                    <th key={p.id} scope="col">
                      <Link href={p.path || `/software/products/${p.slug}`}>{p.name}</Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {comparison.criteria.map((row) => (
                  <tr key={row.id ?? row.criterion}>
                    <th scope="row">{row.criterion}</th>
                    {products.map((p) => {
                      const a = row.assessments?.find((x) => idOf(x.product) === p.id)
                      return <td key={p.id}>{a?.assessment ?? 'Not assessed'}</td>
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        <div style={{ maxWidth: '42rem' }}>
          <RichText data={comparison.body as LexicalDoc} />
          {comparison.bottomLine ? (
            <section
              className="takeaways"
              style={{ marginTop: '2rem' }}
              aria-labelledby="bottom-line"
            >
              <h2 id="bottom-line">Which fits which buyer</h2>
              <p>{comparison.bottomLine}</p>
            </section>
          ) : null}
        </div>
      </div>
    </article>
  )
}
