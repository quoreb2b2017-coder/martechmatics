import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs, EmptyState, PageHead } from '@/components/Common'
import type { Author } from '@/payload-types'
import { getAuthors, getSiteSettings } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600

export const metadata: Metadata = buildMetadata({
  title: 'Authors and editorial team',
  description:
    'The editors, reporters and contributors who write for MartechMatics, and the desks that publish under the MartechMatics name.',
  path: '/authors',
})

function AuthorList({ list }: { list: Author[] }) {
  return (
    <div className="grid grid--3">
      {list.map((a) => (
        <div key={a.id} className="aside-box">
          <h3 style={{ fontSize: 'var(--step-1)' }}>
            <Link href={a.path || `/authors/${a.slug}`}>{a.name}</Link>
          </h3>
          {a.jobTitle ? <p className="meta">{a.jobTitle}</p> : null}
          {a.shortBio ? <p style={{ color: 'var(--ink-2)' }}>{a.shortBio}</p> : null}
        </div>
      ))}
    </div>
  )
}

export default async function AuthorsPage() {
  const authors = await getAuthors()
  const desks = authors.filter((a) => a.kind === 'desk')
  const people = authors.filter((a) => a.kind !== 'desk')
  const staff = people.filter((a) => a.relationship !== 'contributor')
  const contributors = people.filter((a) => a.relationship === 'contributor')

  return (
    <>
      <PageHead
        title="Authors and editorial team"
        image={(await getSiteSettings()).pageImages?.authors}
        lede="Who writes and edits MartechMatics. Pieces produced by an editorial desk are credited to that desk rather than to an individual."
      >
        <Breadcrumbs items={[{ name: 'Authors', path: '/authors' }]} />
      </PageHead>
      <div className="container listing" style={{ gap: '3rem' }}>
        {staff.length ? (
          <section aria-labelledby="staff">
            <h2 id="staff" style={{ marginBottom: '1rem' }}>
              Editors and writers
            </h2>
            <AuthorList list={staff} />
          </section>
        ) : null}
        {desks.length ? (
          <section aria-labelledby="desks">
            <h2 id="desks" style={{ marginBottom: '1rem' }}>
              Editorial desks
            </h2>
            <AuthorList list={desks} />
          </section>
        ) : null}
        {contributors.length ? (
          <section aria-labelledby="contributors">
            <h2 id="contributors" style={{ marginBottom: '1rem' }}>
              Contributors
            </h2>
            <AuthorList list={contributors} />
          </section>
        ) : null}
        {!authors.length ? (
          <EmptyState title="No profiles yet">
            <p>Author profiles appear here once editors add them.</p>
          </EmptyState>
        ) : null}
        <p className="meta">
          <span>
            Want to write for us? Read the{' '}
            <Link href="/contributor-guidelines">contributor guidelines</Link>.
          </span>
        </p>
      </div>
    </>
  )
}
