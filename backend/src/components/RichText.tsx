import { Photo } from './Photo'
import type { ReactNode } from 'react'
import {
  RichText as LexicalRichText,
  type JSXConvertersFunction,
} from '@payloadcms/richtext-lexical/react'
import type { SerializedLexicalNode } from '@payloadcms/richtext-lexical/lexical'

import type { Media } from '@/payload-types'
import { mediaDims, mediaUrl } from '@/lib/docs'
import { createHeadingIdFactory, nodeText, type LexicalDoc } from '@/lib/text'
import { pathForDoc, safeExternalUrl } from '@/lib/urls'

type Node = SerializedLexicalNode & {
  tag?: string
  children?: Node[]
  fields?: Record<string, unknown> & {
    url?: string
    newTab?: boolean
    linkType?: string
    sponsored?: boolean
    doc?: { relationTo?: string; value?: unknown }
  }
  value?: unknown
  relationTo?: string
  checked?: boolean
  listType?: string
}

type BlockFields<T> = { fields: T & { blockType: string; id?: string } }

/**
 * Renders Lexical rich text as semantic HTML:
 * - h2 and h3 get stable ids that match the table of contents
 * - internal links resolve to the linked document's public path
 * - affiliate links get rel="sponsored nofollow"
 * - custom blocks render as figures, pull quotes, callouts and Q&A
 */
export function RichText({
  data,
  className = 'prose',
  insert,
}: {
  data: LexicalDoc
  className?: string
  /** Content placed just before the heading with this id. */
  insert?: { before: string; node: ReactNode }
}) {
  if (!data?.root) return null
  const nextId = createHeadingIdFactory()

  const converters: JSXConvertersFunction = ({ defaultConverters }) => ({
    ...defaultConverters,
    heading: ({ node, nodesToJSX }) => {
      const n = node as unknown as Node
      const children = nodesToJSX({ nodes: (n.children ?? []) as SerializedLexicalNode[] })
      const tag = (['h2', 'h3', 'h4'].includes(n.tag ?? '') ? n.tag : 'h2') as 'h2' | 'h3' | 'h4'
      const id = tag === 'h4' ? undefined : nextId(nodeText(n as never).trim())
      const Tag = tag
      const heading = <Tag id={id}>{children}</Tag>
      return insert && id === insert.before ? (
        <>
          {insert.node}
          {heading}
        </>
      ) : (
        heading
      )
    },
    link: ({ node, nodesToJSX }) => {
      const n = node as unknown as Node
      const children = nodesToJSX({ nodes: (n.children ?? []) as SerializedLexicalNode[] })
      const fields = n.fields ?? {}
      let href: string | undefined
      if (fields.linkType === 'internal' && fields.doc) {
        const value = fields.doc.value as { slug?: string; path?: string } | undefined
        href =
          typeof value === 'object' && value
            ? pathForDoc(fields.doc.relationTo ?? '', value)
            : undefined
      } else {
        const url = String(fields.url ?? '')
        href = url.startsWith('/') || url.startsWith('#') ? url : safeExternalUrl(url)
      }
      if (!href) return <>{children}</>
      const external = /^https?:\/\//.test(href)
      const rel = [
        fields.sponsored ? 'sponsored nofollow' : null,
        external ? 'noopener' : null,
        fields.newTab ? 'noreferrer' : null,
      ]
        .filter(Boolean)
        .join(' ')
      return (
        <a href={href} rel={rel || undefined} target={fields.newTab ? '_blank' : undefined}>
          {children}
        </a>
      )
    },
    autolink: ({ node, nodesToJSX }) => {
      const n = node as unknown as Node
      const href = safeExternalUrl(String(n.fields?.url ?? ''))
      const children = nodesToJSX({ nodes: (n.children ?? []) as SerializedLexicalNode[] })
      return href ? (
        <a href={href} rel="noopener">
          {children}
        </a>
      ) : (
        <>{children}</>
      )
    },
    list: ({ node, nodesToJSX }) => {
      const n = node as unknown as Node
      const children = nodesToJSX({ nodes: (n.children ?? []) as SerializedLexicalNode[] })
      if (n.listType === 'check') return <ul data-checklist>{children}</ul>
      return n.listType === 'number' ? <ol>{children}</ol> : <ul>{children}</ul>
    },
    listitem: ({ node, nodesToJSX, parent }) => {
      const n = node as unknown as Node
      const children = nodesToJSX({ nodes: (n.children ?? []) as SerializedLexicalNode[] })
      const isCheck = (parent as unknown as Node)?.listType === 'check'
      return isCheck ? (
        <li data-checked={n.checked ? 'true' : 'false'}>{children}</li>
      ) : (
        <li>{children}</li>
      )
    },
    upload: ({ node }) => {
      const n = node as unknown as Node
      const media = (typeof n.value === 'object' ? n.value : null) as Media | null
      const src = mediaUrl(media, 'card')
      if (!media || !src) return null
      const dims = mediaDims(media, 'card')
      const stored = (n.fields?.caption as string) || media.caption
      const caption = stored === 'Photo on Pixabay' ? '' : stored
      return (
        <figure className="figure">
          <Photo
            src={src}
            alt={media.alt}
            width={dims.width}
            height={dims.height}
            sizes="(min-width: 64rem) 672px, 100vw"
          />
          {caption ? (
            <figcaption>
              <span>{caption}</span>
            </figcaption>
          ) : null}
        </figure>
      )
    },
    table: ({ node, nodesToJSX }) => {
      const n = node as unknown as Node
      const children = nodesToJSX({ nodes: (n.children ?? []) as SerializedLexicalNode[] })
      return (
        <div className="table-scroll">
          <table>
            <tbody>{children}</tbody>
          </table>
        </div>
      )
    },
    blocks: {
      pullQuote: ({ node }: { node: unknown }) => {
        const f = (
          node as unknown as BlockFields<{
            quote: string
            attribution: string
            attributionRole?: string
            sourceUrl?: string
          }>
        ).fields
        const source = safeExternalUrl(f.sourceUrl)
        return (
          <blockquote className="pull-quote">
            <p>{f.quote}</p>
            <footer>
              {f.attribution}
              {f.attributionRole ? `, ${f.attributionRole}` : ''}
              {source ? (
                <>
                  {' '}
                  (
                  <a href={source} rel="noopener">
                    source
                  </a>
                  )
                </>
              ) : null}
            </footer>
          </blockquote>
        )
      },
      callout: ({ node }: { node: unknown }) => {
        const f = (
          node as unknown as BlockFields<{ variant?: string; title?: string; body: string }>
        ).fields
        return (
          <aside className="callout" data-variant={f.variant ?? 'note'}>
            {f.title ? <strong>{f.title}</strong> : null}
            {f.body.split(/\n{2,}/).map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </aside>
        )
      },
      chart: ({ node }: { node: unknown }) => {
        const f = (
          node as unknown as BlockFields<{
            image: Media | string
            title: string
            caption?: string
            dataSource: string
            dataSourceUrl?: string
            longDescription?: string
          }>
        ).fields
        const media = typeof f.image === 'object' ? f.image : null
        const src = mediaUrl(media, 'hero')
        if (!media || !src) return null
        const dims = mediaDims(media, 'hero')
        const sourceUrl = safeExternalUrl(f.dataSourceUrl)
        const descId = f.id ? `chart-desc-${f.id}` : undefined
        return (
          <figure className="figure">
            <p style={{ fontFamily: 'var(--font-sans)', fontWeight: 700, marginBottom: '0.6rem' }}>
              {f.title}
            </p>
            <Photo
              src={src}
              alt={media.alt}
              width={dims.width}
              height={dims.height}
              sizes="(min-width: 64rem) 672px, 100vw"
              aria-describedby={f.longDescription ? descId : undefined}
            />
            <figcaption>
              {f.caption ? <span>{f.caption}</span> : null}
              <span>
                Source:{' '}
                {sourceUrl ? (
                  <a href={sourceUrl} rel="noopener">
                    {f.dataSource}
                  </a>
                ) : (
                  f.dataSource
                )}
              </span>
            </figcaption>
            {f.longDescription ? (
              <p id={descId} className="visually-hidden">
                {f.longDescription}
              </p>
            ) : null}
          </figure>
        )
      },
      qa: ({ node }: { node: unknown }) => {
        const f = (
          node as unknown as BlockFields<{ question: string; speaker: string; answer: string }>
        ).fields
        return (
          <dl className="qa">
            <dt>{f.question}</dt>
            <dd>
              <b>{f.speaker}:</b> {f.answer}
            </dd>
          </dl>
        )
      },
    },
  })

  return <LexicalRichText className={className} data={data as never} converters={converters} />
}
