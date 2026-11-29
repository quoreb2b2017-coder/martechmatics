import type { SiteSetting } from '@/payload-types'

import { NewsletterForm, type EditionOption } from './Forms'

function editionsOf(settings: SiteSetting): EditionOption[] {
  return (settings.newsletters ?? []).map((n) => ({
    key: n.key,
    name: n.name,
    frequency: n.frequency,
    description: n.description,
    defaultSelected: n.defaultSelected,
  }))
}

/** The full newsletter block: what you get, how often, and the form. */
export function NewsletterBlock({
  settings,
  source,
  headingId = 'newsletter-heading',
}: {
  settings: SiteSetting
  source: string
  headingId?: string
}) {
  const editions = editionsOf(settings)
  if (editions.length === 0) return null
  return (
    <section className="newsletter" aria-labelledby={headingId}>
      <div className="newsletter__copy">
        <h2 id={headingId}>Get the briefing</h2>
        <p>
          A short, curated read on what changed in marketing technology and what it means for your
          team. Written by our editors, with links to the reporting behind every item.
        </p>
        <div className="newsletter__editions">
          {editions.map((e) => (
            <div key={e.key} className="edition">
              <strong>{e.name}</strong>
              <span>{e.frequency}</span>
              <p>{e.description}</p>
            </div>
          ))}
        </div>
      </div>
      <NewsletterForm
        editions={editions}
        partnerOffersEnabled={settings.partnerOffersEnabled}
        source={source}
      />
    </section>
  )
}

/** Compact version for the end of articles. */
export function NewsletterInline({ settings, source }: { settings: SiteSetting; source: string }) {
  const editions = editionsOf(settings)
  if (editions.length === 0) return null
  const primary = editions.find((e) => e.defaultSelected) ?? editions[0]
  return (
    <aside className="newsletter-inline" aria-labelledby="newsletter-inline-heading">
      <h2 id="newsletter-inline-heading">{primary.name}</h2>
      <p>
        {primary.description} {primary.frequency}.
      </p>
      <NewsletterForm editions={[primary]} source={source} compact />
    </aside>
  )
}
