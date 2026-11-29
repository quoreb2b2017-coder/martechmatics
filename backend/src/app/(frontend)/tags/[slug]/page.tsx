import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { Breadcrumbs, PageHead, Pagination, pageNumber } from '@/components/Common'
import { Story } from '@/components/Story'
import { findArticles, getTagBySlug } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'

type Params = { slug: string }
type Search = { page?: string }

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<Search>
}): Promise<Metadata> {
  const { slug } = await params
  const tag = await getTagBySlug(slug)
  if (!tag) return {}
  const count = await findArticles({ where: { tags: { contains: tag.id } }, limit: 1 })
  return buildMetadata({
    title: `${tag.name}: coverage and analysis`,
    description: tag.description || `MartechMatics coverage tagged ${tag.name}.`,
    path: tag.path || `/tags/${slug}`,
    // Thin tag pages (fewer than three pieces) stay out of search indexes.
    noIndex: count.totalDocs < 3 || pageNumber((await searchParams).page) > 1,
  })
}

export default async function TagPage({
  params,
  searchParams,
}: {
  params: Promise<Params>
  searchParams: Promise<Search>
}) {
  const { slug } = await params
  const page = pageNumber((await searchParams).page)
  const tag = await getTagBySlug(slug)
  if (!tag) notFound()
  const result = await findArticles({ where: { tags: { contains: tag.id } }, page, limit: 15 })
  if (result.totalDocs === 0) notFound()
  return (
    <>
      <PageHead title={tag.name} lede={tag.description}>
        <Breadcrumbs
          items={[
            { name: 'Topics', path: '/topics' },
            { name: tag.name, path: tag.path || `/tags/${slug}` },
          ]}
        />
      </PageHead>
      <div className="container listing">
        <div>
          {result.docs.map((a) => (
            <Story key={a.id} article={a} variant="row" heading="h2" showStandfirst />
          ))}
          <Pagination
            page={page}
            totalPages={result.totalPages}
            basePath={tag.path || `/tags/${slug}`}
          />
        </div>
      </div>
    </>
  )
}
