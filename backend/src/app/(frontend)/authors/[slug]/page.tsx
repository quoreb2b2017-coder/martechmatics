import type { Metadata } from 'next'
import { Photo } from '@/components/Photo'
import { notFound } from 'next/navigation'

import { Breadcrumbs, JsonLd, Pagination, pageNumber } from '@/components/Common'
import { StackGlyph } from '@/components/Icons'
import { RichText } from '@/components/RichText'
import { Story } from '@/components/Story'
import { mediaOf, mediaUrl } from '@/lib/docs'
import { personOrDesk } from '@/lib/jsonld'
import { findArticles, getAuthorBySlug } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'
import type { LexicalDoc } from '@/lib/text'
import { safeExternalUrl } from '@/lib/urls'

type Params = { slug: string }
type Search = { page?: string }

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<Search>
}): Promise<Metadata> {
  const author = await getAuthorBySlug((await params).slug)
  if (!author) return {}
  return buildMetadata({
    title:
      author.kind === 'desk'
        ? author.name
        : `${author.name}${author.jobTitle ? `, ${author.jobTitle}` : ''}`,
    description: author.shortBio,
    path: author.path || `/authors/${author.slug}`,
    seo: author.seo,
    type: 'profile',
    noIndex: pageNumber((await searchParams).page) > 1,
  })
}

export default async function AuthorPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<Search>
}) {
  const author = await getAuthorBySlug((await params).slug)
  if (!author) notFound()
  const page = pageNumber((await searchParams).page)
  const articles = await findArticles({
    where: {
      or: [
        { authors: { contains: author.id } },
        { editor: { equals: author.id } },
        { reviewer: { equals: author.id } },
      ],
    },
    page,
    limit: 15,
  })
  const photo = mediaOf(author.photo as never)
  const src = mediaUrl(photo, 'thumb')
  const links = (author.links ?? []).filter((l) => safeExternalUrl(l.url))

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          mainEntity: personOrDesk(author),
        }}
      />
      <div className="page-head">
        <div className="container" style={{ display: 'grid', gap: '1rem' }}>
          <Breadcrumbs
            items={[
              { name: 'Authors', path: '/authors' },
              { name: author.name, path: author.path || `/authors/${author.slug}` },
            ]}
          />
          <div className="opinion-head">
            {src ? (
              <Photo src={src} alt="" width={72} height={72} style={{ borderRadius: '50%' }} />
            ) : (
              <span
                className="author-mark"
                style={{ width: 72, height: 72, borderRadius: '50%' }}
                aria-hidden
              >
                <StackGlyph />
              </span>
            )}
            <div>
              <h1>{author.name}</h1>
              {author.jobTitle ? <p className="meta">{author.jobTitle}</p> : null}
            </div>
          </div>
          {author.shortBio ? <p className="lede">{author.shortBio}</p> : null}
        </div>
      </div>
      <div className="container listing listing--with-aside">
        <div>
          <h2 style={{ marginBottom: '0.5rem' }}>
            {author.kind === 'desk' ? 'Published by this desk' : 'Recent work'}
          </h2>
          {articles.docs.map((a) => (
            <Story key={a.id} article={a} variant="row" heading="h3" showStandfirst />
          ))}
          <Pagination
            page={page}
            totalPages={articles.totalPages}
            basePath={author.path || `/authors/${author.slug}`}
          />
        </div>
        <aside className="article-aside" aria-label="About">
          {author.bio ? (
            <div className="aside-box">
              <h2>About</h2>
              <RichText data={author.bio as LexicalDoc} className="" />
            </div>
          ) : null}
          {author.credentialsVerified && author.credentials?.length ? (
            <div className="aside-box">
              <h2>Background</h2>
              <ul className="link-list">
                {author.credentials.map((c) => (
                  <li key={c.id ?? c.credential}>
                    <span className="link-list__item">{c.credential}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {author.disclosures ? (
            <div className="aside-box">
              <h2>Disclosures</h2>
              <p className="meta">
                <span>{author.disclosures}</span>
              </p>
            </div>
          ) : null}
          {links.length ? (
            <div className="aside-box">
              <h2>Elsewhere</h2>
              <ul className="link-list">
                {links.map((l) => (
                  <li key={l.id ?? l.url}>
                    <a href={safeExternalUrl(l.url)} rel="me noopener">
                      {l.label}
                    </a>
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
