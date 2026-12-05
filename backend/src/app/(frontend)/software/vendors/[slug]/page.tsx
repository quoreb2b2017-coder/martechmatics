import type { Metadata } from 'next'
import { Photo } from '@/components/Photo'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/Common'
import { RichText } from '@/components/RichText'
import { ProductTable, Reviewed, VendorDisclosure } from '@/components/Software'
import type { Author, Vendor } from '@/payload-types'
import { formatDay } from '@/lib/dates'
import { mediaOf, mediaUrl, populated } from '@/lib/docs'
import { findOneBySlug, getProducts } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'
import type { LexicalDoc } from '@/lib/text'
import { hostnameOf, safeExternalUrl } from '@/lib/urls'

export const revalidate = 600

// Rendered on first request, then cached and revalidated (ISR).
export async function generateStaticParams() {
  return []
}

type Params = { slug: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const vendor = await findOneBySlug<Vendor>('vendors', (await params).slug)
  if (!vendor) return {}
  return buildMetadata({
    title: `${vendor.name}: vendor profile`,
    description: vendor.summary,
    path: vendor.path || '/software',
    seo: vendor.seo,
  })
}

export default async function VendorPage({ params }: { params: Promise<Params> }) {
  const vendor = await findOneBySlug<Vendor>('vendors', (await params).slug)
  if (!vendor) notFound()
  const products = await getProducts({ vendor: { equals: vendor.id } })
  const logo = mediaOf(vendor.logo as never)
  const logoSrc = mediaUrl(logo, 'thumb')
  const website = safeExternalUrl(vendor.website)
  const reviewer = populated(vendor.reviewedBy as Author | string)

  return (
    <article>
      <div className="container">
        <header className="article-head">
          <Breadcrumbs
            items={[
              { name: 'Software comparisons', path: '/software' },
              { name: vendor.name, path: vendor.path || '/software' },
            ]}
          />
          <div className="label-row">
            <span className="format-tag">Vendor profile</span>
          </div>
          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
            {logoSrc && logo ? (
              <Photo
                src={logoSrc}
                alt={logo.alt}
                width={64}
                height={64}
                style={{ borderRadius: 8, objectFit: 'contain', background: 'var(--surface)' }}
              />
            ) : null}
            <h1>{vendor.name}</h1>
          </div>
          <p className="standfirst">{vendor.summary}</p>
          <p className="meta">
            <Reviewed date={vendor.lastReviewedAt} by={reviewer} />
            {website ? (
              <a href={website} rel="noopener">
                {hostnameOf(website)}
              </a>
            ) : null}
          </p>
        </header>
      </div>
      <div className="container article-layout">
        <div>
          <VendorDisclosure vendors={[vendor]} />
          {vendor.facts?.length ? (
            <section className="fact-panel" aria-labelledby="vendor-facts">
              <h2 id="vendor-facts">Company facts</h2>
              <dl>
                {vendor.facts.map((f) => (
                  <div key={f.id ?? f.label} style={{ display: 'contents' }}>
                    <dt>{f.label}</dt>
                    <dd>
                      {f.value}{' '}
                      <span className="meta" style={{ display: 'inline' }}>
                        (
                        {safeExternalUrl(f.sourceUrl) ? (
                          <a href={safeExternalUrl(f.sourceUrl)} rel="noopener">
                            source
                          </a>
                        ) : (
                          'source'
                        )}
                        , checked {formatDay(f.verifiedOn, true)})
                      </span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          <RichText data={vendor.overview as LexicalDoc} />
          {products.length ? (
            <section style={{ marginTop: '2.5rem' }} aria-labelledby="vendor-products">
              <h2 id="vendor-products" style={{ fontSize: 'var(--step-2)', marginBottom: '1rem' }}>
                Products we cover
              </h2>
              <ProductTable products={products} />
            </section>
          ) : null}
        </div>
        <aside className="article-aside" aria-label="About vendor profiles">
          <div className="aside-box">
            <h2>About this profile</h2>
            <p className="meta">
              <span>
                Profiles are written by our editors, not supplied by vendors. Vendors can flag
                factual errors through our <Link href="/contact">contact form</Link>.
              </span>
            </p>
          </div>
        </aside>
      </div>
    </article>
  )
}
