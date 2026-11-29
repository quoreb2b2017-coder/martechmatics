import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { Breadcrumbs } from '@/components/Common'
import { RichText } from '@/components/RichText'
import type { Article } from '@/payload-types'
import { formatDay } from '@/lib/dates'
import { getNewsletterIssueBySlug } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'
import type { LexicalDoc } from '@/lib/text'

export const revalidate = 600

// Rendered on first request, then cached and revalidated (ISR).
export async function generateStaticParams() {
  return []
}

type Params = { slug: string }

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const issue = await getNewsletterIssueBySlug((await params).slug)
  if (!issue) return {}
  return buildMetadata({
    title: issue.title,
    description: issue.intro,
    path: issue.path || `/newsletter/${issue.slug}`,
  })
}

export default async function IssuePage({ params }: { params: Promise<Params> }) {
  const issue = await getNewsletterIssueBySlug((await params).slug)
  if (!issue) notFound()
  return (
    <article className="container" style={{ maxWidth: '46rem', paddingBottom: '3rem' }}>
      <header className="article-head">
        <Breadcrumbs
          items={[
            { name: 'Newsletters', path: '/newsletter' },
            { name: issue.title, path: issue.path || '/newsletter' },
          ]}
        />
        <p className="meta">
          <span>{formatDay(issue.issueDate)}</span>
        </p>
        <h1>{issue.title}</h1>
        {issue.intro ? <p className="standfirst">{issue.intro}</p> : null}
      </header>
      {(issue.items ?? []).map((item) => {
        const a = typeof item.article === 'object' ? (item.article as Article) : null
        if (!a) return null
        return (
          <section key={item.id ?? a.id} className="result">
            <h2>
              <Link href={a.path || '#'}>{a.title}</Link>
            </h2>
            <p>{item.note || a.standfirst}</p>
          </section>
        )
      })}
      <RichText data={issue.body as LexicalDoc} />
    </article>
  )
}
