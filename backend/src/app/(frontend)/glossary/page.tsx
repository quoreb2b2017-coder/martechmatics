import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs, EmptyState, JsonLd, PageHead } from '@/components/Common'
import { itemListJsonLd } from '@/lib/jsonld'
import { getGlossaryTerms, getSiteSettings } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600

export const metadata: Metadata = buildMetadata({
  title: 'Marketing technology glossary',
  description:
    'Plain-language definitions of the terms B2B marketers meet when buying, building and running a marketing technology stack.',
  path: '/glossary',
})

export default async function GlossaryIndex() {
  const terms = await getGlossaryTerms()
  const groups = new Map<string, typeof terms>()
  for (const t of terms) {
    const letter = /^[a-z]/i.test(t.term) ? t.term[0].toUpperCase() : '#'
    groups.set(letter, [...(groups.get(letter) ?? []), t])
  }
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

  return (
    <>
      <PageHead
        title="Glossary"
        image={(await getSiteSettings()).pageImages?.glossary}
        lede="Plain-language definitions of the terms you meet when buying, building and running a marketing technology stack."
        below={
          <>
            {terms.length ? (
              <nav className="alpha-nav" aria-label="Jump to letter">
                {letters.map((l) =>
                  groups.has(l) ? (
                    <a key={l} href={`#letter-${l}`}>
                      {l}
                    </a>
                  ) : (
                    <span key={l} aria-hidden>
                      {l}
                    </span>
                  ),
                )}
              </nav>
            ) : null}
          </>
        }
      >
        <Breadcrumbs
          items={[
            { name: 'Research and guides', path: '/resources' },
            { name: 'Glossary', path: '/glossary' },
          ]}
        />
      </PageHead>
      <div className="container listing">
        <div className="narrow">
          {terms.length === 0 ? (
            <EmptyState title="The glossary is being written">
              <p>Definitions appear here as editors publish them.</p>
            </EmptyState>
          ) : (
            [...groups.entries()].map(([letter, list]) => (
              <section
                key={letter}
                id={`letter-${letter}`}
                className="glossary-group"
                aria-labelledby={`h-${letter}`}
              >
                <h2 id={`h-${letter}`}>{letter}</h2>
                {list.map((t) => (
                  <div key={t.id} className="glossary-entry">
                    <h3>
                      <Link href={t.path || `/glossary/${t.slug}`}>
                        {t.term}
                        {t.abbreviation ? ` (${t.abbreviation})` : ''}
                      </Link>
                    </h3>
                    <p>{t.shortDefinition}</p>
                  </div>
                ))}
              </section>
            ))
          )}
        </div>
      </div>
      <JsonLd
        data={itemListJsonLd(
          'MartechMatics glossary',
          terms.map((t) => ({ name: t.term, path: t.path || `/glossary/${t.slug}` })),
        )}
      />
    </>
  )
}
