import { Photo } from './Photo'
import Link from 'next/link'

import type { Article } from '@/payload-types'
import { FORMATS } from '@/lib/constants'
import { authorsOf, mediaDims, mediaOf, mediaUrl, pillarOf } from '@/lib/docs'
import { isNewsFormat } from '@/lib/queries'

import { FormatTag, PublishedDate, TopicLabel } from './Labels'

type Variant = 'cover' | 'lead' | 'card' | 'row' | 'compact'

type Props = {
  article: Article
  variant?: Variant
  heading?: 'h2' | 'h3'
  showStandfirst?: boolean
  showImage?: boolean
  priority?: boolean
}

/**
 * One story teaser, in four sizes. Every teaser carries its topic (colored by
 * stack layer), its format when it is not straight news, a byline and a date.
 */
export function Story({
  article,
  variant = 'card',
  heading = 'h3',
  showStandfirst,
  showImage = true,
  priority,
}: Props) {
  const pillar = pillarOf(article)
  const authors = authorsOf(article)
  const image = mediaOf(article.featuredImage as never)
  const size =
    variant === 'lead' || variant === 'cover' ? 'hero' : variant === 'compact' ? 'thumb' : 'card'
  const src = showImage ? mediaUrl(image, size) : null
  const dims = mediaDims(image, size)
  const Heading = heading
  const standfirst = showStandfirst ?? (variant === 'lead' || variant === 'card')
  const href = article.path || '#'

  return (
    <article className={`story story--${variant}${src ? ' story--has-media' : ''}`}>
      {src ? (
        <Link className="story__media" href={href} tabIndex={-1} aria-hidden>
          <Photo
            src={src}
            alt=""
            width={dims.width}
            height={dims.height}
            priority={priority}
            sizes={
              variant === 'lead' || variant === 'cover'
                ? '(min-width: 64rem) 760px, 100vw'
                : variant === 'compact'
                  ? '88px'
                  : variant === 'row'
                    ? '280px'
                    : '(min-width: 64rem) 400px, 100vw'
            }
          />
        </Link>
      ) : null}
      <div className="story__body">
        <div className="label-row">
          <TopicLabel category={pillar} />
          <FormatTag format={article.format} commercial={article.sponsorship?.status} />
        </div>
        <Heading className="story__title">
          <Link href={href}>{article.title}</Link>
        </Heading>
        {standfirst && article.standfirst ? (
          <p className="story__standfirst">{article.standfirst}</p>
        ) : null}
        <p className="meta">
          {authors.length ? <span>{authors.map((a) => a.name).join(' and ')}</span> : null}
          <PublishedDate
            publishedAt={article.publishedAt}
            updatedAt={article.lastSubstantiveUpdateAt}
            withTime={isNewsFormat(article.format) && variant !== 'card'}
          />
          {variant === 'lead' && article.readingTime && !isNewsFormat(article.format) ? (
            <span>{article.readingTime} min read</span>
          ) : null}
        </p>
      </div>
    </article>
  )
}

export function formatName(article: Article): string {
  return FORMATS[article.format]?.label ?? 'Article'
}
