import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/Common'
import { RichText } from '@/components/RichText'
import { PRICING_LABELS, Reviewed, SUPPORT_LABELS, VendorDisclosure } from '@/components/Software'
import type { Author, Product, SoftwareCategory, Vendor } from '@/payload-types'
import { formatDay } from '@/lib/dates'
import { populated, populatedMany } from '@/lib/docs'
import { findOneBySlug } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'
import type { LexicalDoc } from '@/lib/text'
import { safeExternalUrl } from '@/lib/urls'

export const revalidate = 600

// Rendered on first request, then cached and revalidated (ISR).
export async function generateStaticParams() {
  return []
}

type Params = { slug: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const product = await findOneBySlug<Product>('products', (await params).slug)
  if (!product) return {}
  return buildMetadata({
    title: `${product.name}: features, pricing model and fit`,
    description: product.summary,
    path: product.path || '/software',
    seo: product.seo,
  })
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const product = await findOneBySlug<Product>('products', (await params).slug)
  if (!product) notFound()
  const vendor = populated(product.vendor as Vendor | string)
  const categories = populatedMany(product.categories as Array<SoftwareCategory | string>)
  const reviewer = populated(product.reviewedBy as Author | string)
  const affiliate = safeExternalUrl(product.affiliateUrl)
  const official = safeExternalUrl(product.productUrl)
  const pricingSource = safeExternalUrl(product.pricingSourceUrl)

  return (
    <article>
      <div className="container">
        <header className="article-head">
          <Breadcrumbs
            items={[
              { name: 'Software comparisons', path: '/software' },
              ...(categories[0]
                ? [
                    {
                      name: categories[0].name,
                      path: categories[0].path || `/software/${categories[0].slug}`,
                    },
                  ]
                : []),
              { name: product.name, path: product.path || '/software' },
            ]}
          />
          <div className="label-row">
            <span className="format-tag">Product profile</span>
            {vendor ? (
              <Link
                className="topic-label"
                data-layer="orchestration"
                href={vendor.path || `/software/vendors/${vendor.slug}`}
              >
                {vendor.name}
              </Link>
            ) : null}
          </div>
          <h1>{product.name}</h1>
          <p className="standfirst">{product.summary}</p>
          <p className="meta">
            <Reviewed date={product.lastReviewedAt} by={reviewer} />
          </p>
        </header>
      </div>
      <div className="container article-layout">
        <div>
          {vendor ? <VendorDisclosure vendors={[vendor]} /> : null}
          {affiliate && !vendor?.commercial?.affiliate ? (
            <div className="notice" data-kind="affiliate" role="note">
              <strong>Affiliate link</strong>
              <p>
                The visit link on this page is an affiliate link. We may earn a commission if you
                buy, at no cost to you. <Link href="/affiliate-disclosure">Read the policy</Link>
              </p>
            </div>
          ) : null}
          {product.suitedTo || product.considerations ? (
            <section className="fact-panel" aria-labelledby="fit">
              <h2 id="fit">Fit</h2>
              <dl>
                {product.suitedTo ? (
                  <>
                    <dt>Who it suits</dt>
                    <dd>{product.suitedTo}</dd>
                  </>
                ) : null}
                {product.considerations ? (
                  <>
                    <dt>Check before buying</dt>
                    <dd>{product.considerations}</dd>
                  </>
                ) : null}
              </dl>
            </section>
          ) : null}
          <RichText data={product.assessment as LexicalDoc} />

          <section style={{ marginTop: '2.5rem' }} aria-labelledby="pricing">
            <h2 id="pricing" style={{ fontSize: 'var(--step-2)', marginBottom: '0.75rem' }}>
              Pricing
            </h2>
            <p>
              <strong>
                {product.pricingModel
                  ? PRICING_LABELS[product.pricingModel]
                  : 'The vendor does not publish a pricing model.'}
              </strong>
            </p>
            {product.pricingNotes ? (
              <p style={{ marginTop: '0.5rem' }}>{product.pricingNotes}</p>
            ) : null}
            <p className="meta" style={{ marginTop: '0.5rem' }}>
              {pricingSource ? (
                <a href={pricingSource} rel="noopener">
                  Vendor pricing page
                </a>
              ) : null}
              {product.pricingVerifiedOn ? (
                <span>
                  Checked {formatDay(product.pricingVerifiedOn)}. Prices change; confirm with the
                  vendor.
                </span>
              ) : null}
            </p>
          </section>

          {product.features?.length ? (
            <section style={{ marginTop: '2.5rem' }} aria-labelledby="features">
              <h2 id="features" style={{ fontSize: 'var(--step-2)', marginBottom: '0.75rem' }}>
                Features
              </h2>
              <div className="table-scroll">
                <table className="compare-table">
                  <thead>
                    <tr>
                      <th scope="col">Feature</th>
                      <th scope="col">Availability</th>
                      <th scope="col">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {product.features.map((f) => (
                      <tr key={f.id ?? f.feature}>
                        <th scope="row">{f.feature}</th>
                        <td>
                          <span className="support" data-support={f.support}>
                            {SUPPORT_LABELS[f.support] ?? f.support}
                          </span>
                        </td>
                        <td>
                          {f.note}
                          {safeExternalUrl(f.sourceUrl) ? (
                            <>
                              {' '}
                              <a href={safeExternalUrl(f.sourceUrl)} rel="noopener">
                                Docs
                              </a>
                            </>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          ) : null}

          {product.integrations?.length ? (
            <section style={{ marginTop: '2.5rem' }} aria-labelledby="integrations">
              <h2 id="integrations" style={{ fontSize: 'var(--step-2)', marginBottom: '0.75rem' }}>
                Integrations
              </h2>
              <ul className="tag-list">
                {product.integrations.map((i) => (
                  <li key={i.id ?? i.name}>
                    <span className="format-tag">
                      {i.name} ({i.kind})
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
        <aside className="article-aside" aria-label="Product links">
          <div className="aside-box">
            <h2>Visit {product.name}</h2>
            {affiliate ? (
              <a className="btn" href={affiliate} rel="sponsored nofollow noopener" target="_blank">
                Visit the vendor site
              </a>
            ) : official ? (
              <a className="btn btn--quiet" href={official} rel="noopener" target="_blank">
                Visit the vendor site
              </a>
            ) : null}
            {categories.map((c) => (
              <Link
                key={c.id}
                className="section-head__link"
                href={c.path || `/software/${c.slug}`}
              >
                More {c.name.toLowerCase()} software
              </Link>
            ))}
          </div>
        </aside>
      </div>
    </article>
  )
}
