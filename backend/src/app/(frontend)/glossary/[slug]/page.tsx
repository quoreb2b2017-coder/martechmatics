import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs, JsonLd, PageHead } from '@/components/Common'
import { TopicLabel } from '@/components/Labels'
import { RichText } from '@/components/RichText'
import { Story } from '@/components/Story'
import type { Article, Category, GlossaryTerm } from '@/payload-types'
import { formatDay } from '@/lib/dates'
import { populated, populatedMany } from '@/lib/docs'
import { definedTermJsonLd } from '@/lib/jsonld'
import { getCategoryCounts, getGlossaryTermBySlug, listGlossaryParams } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'
import type { LexicalDoc } from '@/lib/text'

export const revalidate = 600
export const dynamicParams = true

type Params = { slug: string }

export async function generateStaticParams(): Promise<Params[]> {
  try {
    return await listGlossaryParams()
  } catch {
    return []
  }
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const term = await getGlossaryTermBySlug((await params).slug)
  if (!term) return {}
  return buildMetadata({
    title: `What is ${term.abbreviation ? `${term.abbreviation} (${term.term})` : term.term}? Definition`,
    description: term.shortDefinition,
    path: term.path || `/glossary/${term.slug}`,
    seo: term.seo,
  })
}

export default async function GlossaryTermPage({ params }: { params: Promise<Params> }) {
  const [term, counts] = await Promise.all([
    getGlossaryTermBySlug((await params).slug),
    getCategoryCounts(),
  ])
  if (!term) notFound()
  const category = populated(term.category as Category | string)
  const relatedTerms = populatedMany(term.relatedTerms as Array<GlossaryTerm | string>)
  const relatedArticles = populatedMany(term.relatedArticles as Array<Article | string>)

  return (
    <article>
      <JsonLd data={definedTermJsonLd(term)} />
      <PageHead
        title={`${term.term}${term.abbreviation ? ` (${term.abbreviation})` : ''}`}
        lede={term.shortDefinition}
        image={term.image}
        below={
          <p className="meta">
            {term.lastReviewedAt ? (
              <span>Last reviewed {formatDay(term.lastReviewedAt)}</span>
            ) : null}
            <span>By MartechMatics Editorial</span>
          </p>
        }
      >
        <Breadcrumbs
          items={[
            { name: 'Glossary', path: '/glossary' },
            { name: term.term, path: term.path || `/glossary/${term.slug}` },
          ]}
        />
        <div className="label-row">
          <span className="format-tag">Glossary</span>
          {/* A topic without published articles has no page, so it is not linked. */}
          <TopicLabel category={category} link={!!category && (counts.get(category.id) ?? 0) > 0} />
        </div>
      </PageHead>
      <div className="container listing listing--with-aside">
        <div>
          <RichText data={term.body as LexicalDoc} />
          {relatedArticles.length ? (
            <section style={{ marginTop: '3rem' }} aria-labelledby="term-reading">
              <h2 id="term-reading" style={{ fontSize: 'var(--step-2)', marginBottom: '0.5rem' }}>
                Further reading
              </h2>
              {relatedArticles.map((a) => (
                <Story key={a.id} article={a} variant="row" showStandfirst />
              ))}
            </section>
          ) : null}
        </div>
        <aside className="article-aside" aria-label="Related terms">
          {relatedTerms.length ? (
            <div className="aside-box">
              <h2>Related terms</h2>
              <ul className="link-list">
                {relatedTerms.map((t) => (
                  <li key={t.id}>
                    <Link href={t.path || `/glossary/${t.slug}`}>{t.term}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          <div className="aside-box">
            <h2>Suggest a term</h2>
            <p className="meta">
              <span>
                Missing a definition or spotted an error?{' '}
                <Link href="/contact">Tell the editors</Link>.
              </span>
            </p>
          </div>
        </aside>
      </div>
    </article>
  )
}
