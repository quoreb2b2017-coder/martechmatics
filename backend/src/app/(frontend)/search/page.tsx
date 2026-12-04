import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs, EmptyState, PageHead, Pagination, pageNumber } from '@/components/Common'
import { SearchBar } from '@/components/SearchBar'
import { formatDay } from '@/lib/dates'
import { getSiteSettings, search } from '@/lib/queries'

export const metadata: Metadata = {
  title: 'Search',
  robots: { index: false, follow: true },
}

type Search = { q?: string; page?: string }

export default async function SearchPage({ searchParams }: { searchParams: Promise<Search> }) {
  const { q = '', page: rawPage } = await searchParams
  const query = q.trim().slice(0, 120)
  const page = pageNumber(rawPage)
  const results = query ? await search(query, page) : null

  return (
    <>
      <PageHead
        title="Search"
        image={(await getSiteSettings()).pageImages?.search}
        below={
          <SearchBar
            id="q"
            hero
            defaultValue={query}
            placeholder="Search articles, guides, terms and software"
            autoFocus={!query}
          />
        }
      >
        <Breadcrumbs items={[{ name: 'Search', path: '/search' }]} />
      </PageHead>
      <div className="container listing">
        <div className="narrow">
          {!query ? (
            <p className="meta">
              <span>
                Try a topic such as intent data, lead scoring or attribution, or browse{' '}
                <Link href="/topics">all topics</Link>.
              </span>
            </p>
          ) : results && results.totalDocs > 0 ? (
            <section aria-labelledby="results-heading">
              <h2
                id="results-heading"
                className="meta"
                style={{ fontSize: '0.9375rem', fontWeight: 500, marginBottom: '0.5rem' }}
                aria-live="polite"
              >
                {results.totalDocs} result{results.totalDocs === 1 ? '' : 's'} for “{query}”
              </h2>
              {results.docs.map((r) => (
                <article key={r.id} className="result">
                  <p className="meta">
                    <span>{r.kind}</span>
                    {r.date ? <span>{formatDay(r.date)}</span> : null}
                  </p>
                  <h2>
                    <Link href={r.path}>{r.title}</Link>
                  </h2>
                  {r.excerpt ? <p>{r.excerpt}</p> : null}
                </article>
              ))}
              <Pagination
                page={page}
                totalPages={results.totalPages}
                basePath="/search"
                params={{ q: query }}
              />
            </section>
          ) : (
            <EmptyState title={`Nothing found for “${query}”`}>
              <p>Check the spelling, try a broader term, or look the term up in the glossary.</p>
              <p>
                <Link className="btn btn--quiet btn--small" href="/glossary">
                  Open the glossary
                </Link>
              </p>
            </EmptyState>
          )}
        </div>
      </div>
    </>
  )
}
