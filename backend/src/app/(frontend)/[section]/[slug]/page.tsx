import type { Metadata } from 'next'
import { notFound, permanentRedirect } from 'next/navigation'

import { ArticleView } from '@/components/ArticleView'
import type { Category, Tag } from '@/payload-types'
import { SECTIONS, isSectionKey } from '@/lib/constants'
import { authorsOf, mediaOf, populatedMany } from '@/lib/docs'
import {
  findArticlePathBySlug,
  getArticleByPath,
  getRelatedArticles,
  getSiteSettings,
  listArticleParams,
} from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600
export const dynamicParams = true

type Params = { section: string; slug: string }

export async function generateStaticParams(): Promise<Params[]> {
  try {
    return await listArticleParams()
  } catch {
    return []
  }
}

async function load(params: Promise<Params>) {
  const { section, slug } = await params
  if (!isSectionKey(section)) return null
  const article = await getArticleByPath(section, slug)
  if (!article) {
    // The pillar may have moved sections: send readers to the current URL.
    const target = await findArticlePathBySlug(slug)
    if (target && target !== `/${section}/${slug}`) permanentRedirect(target)
    return null
  }
  return article
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const article = await load(params)
  if (!article) return {}
  const pillar =
    typeof article.primaryCategory === 'object' ? (article.primaryCategory as Category) : null
  return buildMetadata({
    title: article.title,
    description: article.standfirst,
    path: article.path || '/',
    seo: article.seo,
    image: mediaOf(article.featuredImage as never),
    type: 'article',
    publishedTime: article.publishedAt,
    modifiedTime: article.lastSubstantiveUpdateAt ?? article.publishedAt,
    authors: authorsOf(article).map((a) => a.name),
    section:
      pillar?.name ??
      (article.section && isSectionKey(article.section)
        ? SECTIONS[article.section].label
        : undefined),
    tags: populatedMany(article.tags as Array<Tag | string>).map((t) => t.name),
    noIndex: article.workflowStatus === 'archived',
  })
}

export default async function ArticlePage({ params }: { params: Promise<Params> }) {
  const article = await load(params)
  if (!article) notFound()
  const [related, settings] = await Promise.all([getRelatedArticles(article, 7), getSiteSettings()])
  return <ArticleView article={article} related={related} settings={settings} />
}
