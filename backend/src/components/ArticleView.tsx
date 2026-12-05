import { Photo } from './Photo'
import Link from 'next/link'

import type {
  Article,
  Author,
  Category,
  Media,
  SiteSetting,
  SoftwareCategory,
  Tag,
} from '@/payload-types'
import { FORMATS, SECTIONS, isSectionKey } from '@/lib/constants'
import { formatDateTime, formatDay, isWithinDays, isoDate } from '@/lib/dates'
import { getDisclosures } from '@/lib/disclosures'
import {
  authorsOf,
  layerOf,
  mediaDims,
  mediaOf,
  mediaUrl,
  pillarOf,
  populated,
  populatedMany,
} from '@/lib/docs'
import { articleJsonLd } from '@/lib/jsonld'
import { extractToc, type LexicalDoc } from '@/lib/text'
import { absoluteUrl, safeExternalUrl } from '@/lib/urls'

import { AdSlot } from './AdSlot'
import { Breadcrumbs, JsonLd } from './Common'
import { StackGlyph } from './Icons'
import { FormatTag, TopicLabel } from './Labels'
import { NewsletterInline } from './Newsletter'
import { RichText } from './RichText'
import { ReadingAids } from './ReadingAids'
import { Share } from './Share'
import { Story } from './Story'

type Props = { article: Article; related: Article[]; settings: SiteSetting }

const CORRECTION_LABEL: Record<string, string> = {
  correction: 'Correction',
  clarification: 'Clarification',
  note: 'Editor’s note',
}

function AuthorAvatar({ author, size = 40 }: { author: Author; size?: number }) {
  const photo = mediaOf(author.photo as never)
  const src = mediaUrl(photo, 'thumb')
  if (src)
    return (
      <Photo
        className="byline__avatar"
        src={src}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
      />
    )
  return (
    <span className="author-mark byline__avatar" style={{ width: size, height: size }} aria-hidden>
      <StackGlyph />
    </span>
  )
}

function Byline({ article, authors }: { article: Article; authors: Author[] }) {
  const editor = populated(article.editor as Author | string)
  const reviewer = populated(article.reviewer as Author | string)
  const isNews = FORMATS[article.format].family === 'news'
  const fmt = isNews ? formatDateTime : (v: string) => formatDay(v)
  return (
    <div className="byline">
      <div className="byline__people">
        {authors[0] ? <AuthorAvatar author={authors[0]} /> : null}
        <div>
          <div className="byline__names">
            By{' '}
            {authors.map((a, i) => (
              <span key={a.id}>
                {i > 0 ? (i === authors.length - 1 ? ' and ' : ', ') : null}
                <Link href={a.path || `/authors/${a.slug}`} rel="author">
                  {a.name}
                </Link>
              </span>
            ))}
          </div>
          {editor || reviewer ? (
            <div className="byline__credits">
              {editor ? (
                <>
                  Edited by{' '}
                  <Link href={editor.path || `/authors/${editor.slug}`}>{editor.name}</Link>
                </>
              ) : null}
              {editor && reviewer ? '. ' : null}
              {reviewer ? (
                <>
                  Reviewed by{' '}
                  <Link href={reviewer.path || `/authors/${reviewer.slug}`}>{reviewer.name}</Link>
                </>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
      <div className="byline__dates">
        {article.publishedAt ? (
          <span>
            Published{' '}
            <time dateTime={isoDate(article.publishedAt)}>{fmt(article.publishedAt)}</time>
          </span>
        ) : (
          <span>Not yet published</span>
        )}
        {article.lastSubstantiveUpdateAt ? (
          <span>
            <strong>Updated</strong>{' '}
            <time dateTime={isoDate(article.lastSubstantiveUpdateAt)}>
              {fmt(article.lastSubstantiveUpdateAt)}
            </time>
          </span>
        ) : null}
        {article.readingTime && !isNews ? <span>{article.readingTime} min read</span> : null}
      </div>
    </div>
  )
}

function FormatPanels({ article }: { article: Article }) {
  if (article.format === 'interview' && article.interview?.intervieweeName) {
    const i = article.interview
    return (
      <section className="fact-panel" aria-labelledby="about-interview">
        <h2 id="about-interview">About this interview</h2>
        <dl>
          <dt>Interviewee</dt>
          <dd>
            {i.intervieweeName}, {i.intervieweeRole}
          </dd>
          {i.conductedOn ? (
            <>
              <dt>Conducted</dt>
              <dd>
                {formatDay(i.conductedOn)}
                {i.method
                  ? `, by ${i.method === 'in-person' ? 'meeting in person' : i.method === 'video' ? 'video call' : i.method}`
                  : ''}
              </dd>
            </>
          ) : null}
          {i.editNote ? (
            <>
              <dt>Editing</dt>
              <dd>{i.editNote}</dd>
            </>
          ) : null}
        </dl>
      </section>
    )
  }
  if (article.format === 'case-study' && article.caseStudy?.organization) {
    const c = article.caseStudy
    return (
      <section className="fact-panel" aria-labelledby="case-summary">
        <h2 id="case-summary">Case summary</h2>
        <dl>
          <dt>Organization</dt>
          <dd>{c.organization}</dd>
          {c.context ? (
            <>
              <dt>Situation</dt>
              <dd>{c.context}</dd>
            </>
          ) : null}
          {c.approach ? (
            <>
              <dt>Approach</dt>
              <dd>{c.approach}</dd>
            </>
          ) : null}
          {c.outcome ? (
            <>
              <dt>Outcome</dt>
              <dd>{c.outcome}</dd>
            </>
          ) : null}
        </dl>
      </section>
    )
  }
  if (article.format === 'research' && article.research) {
    const r = article.research
    return (
      <section className="fact-panel" aria-labelledby="about-research">
        <h2 id="about-research">
          {r.isOriginalResearch ? 'About this research' : 'About the research covered here'}
        </h2>
        <dl>
          <dt>Conducted by</dt>
          <dd>
            {r.isOriginalResearch
              ? 'MartechMatics'
              : 'A third party, credited in the sources below. MartechMatics did not conduct this research.'}
          </dd>
          {r.methodologySummary ? (
            <>
              <dt>Method</dt>
              <dd>{r.methodologySummary}</dd>
            </>
          ) : null}
          {r.sampleDescription ? (
            <>
              <dt>Sample</dt>
              <dd>{r.sampleDescription}</dd>
            </>
          ) : null}
          {r.fieldworkDates ? (
            <>
              <dt>Fieldwork</dt>
              <dd>{r.fieldworkDates}</dd>
            </>
          ) : null}
          {r.limitations ? (
            <>
              <dt>Limitations</dt>
              <dd>{r.limitations}</dd>
            </>
          ) : null}
        </dl>
        {r.methodologyDetails ? (
          <a href="#methodology" className="section-head__link">
            Full methodology
          </a>
        ) : null}
      </section>
    )
  }
  return null
}

function ArticlePhoto({ image, src }: { image: Media; src: string }) {
  return (
    <figure className="figure">
      <Photo
        src={src}
        alt={image.alt}
        width={1800}
        height={1125}
        sizes="(min-width: 64rem) 720px, 100vw"
      />
    </figure>
  )
}

export function ArticleView({ article, related, settings }: Props) {
  const def = FORMATS[article.format]
  const family = def.family
  const pillar = pillarOf(article)
  const sub = populated(article.subcategory as Category | string)
  const authors = authorsOf(article)
  const image = mediaOf(article.featuredImage as never)
  const heroSrc = mediaUrl(image, 'hero')
  const heroDims = mediaDims(image, 'hero')
  const tags = populatedMany(article.tags as Array<Tag | string>)
  const softwareCats = populatedMany(article.softwareCategories as Array<SoftwareCategory | string>)
  const disclosures = getDisclosures({
    format: article.format,
    sponsorship: article.sponsorship,
    affiliate: article.affiliate,
    aiAssistance: article.aiAssistance,
    body: article.body as LexicalDoc,
  })
  const toc = extractToc(article.body as LexicalDoc)
  const h2s = toc.filter((t) => t.level === 2)
  const midHeading = h2s[Math.floor(h2s.length / 2)]
  const inside = mediaOf(article.bodyImage as never)
  const insideSrc = mediaUrl(inside, 'hero')
  const showToc =
    toc.length >= 3 && ['analysis', 'resource', 'research', 'software'].includes(family)
  const showTakeaways = !!article.keyTakeaways?.length && !['news', 'opinion'].includes(family)
  const corrections = [...(article.corrections ?? [])].sort((a, b) => (a.date < b.date ? 1 : -1))
  const recentCorrection = corrections.find((c) => isWithinDays(c.date, 45))
  const sources = (article.sources ?? []).filter((s) => s.title)
  const url = absoluteUrl(article.path || '/')
  const sectionKey = article.section && isSectionKey(article.section) ? article.section : 'news'
  const archived = article.workflowStatus === 'archived'

  const crumbs = [
    { name: SECTIONS[sectionKey].label, path: `/${sectionKey}` },
    ...(pillar && sectionKey !== 'news'
      ? [{ name: pillar.name, path: pillar.path || `/topics/${pillar.slug}` }]
      : []),
    { name: article.title, path: article.path || '/' },
  ]

  const isPersonOpinion = family === 'opinion' && authors[0]?.kind === 'person'

  return (
    <article data-family={family} data-layer={layerOf(pillar)}>
      <JsonLd data={articleJsonLd(article, authors, image)} />
      <div className="article-top">
        <header className={`container article-head${heroSrc ? ' article-head--photo' : ''}`}>
          <div className="article-head__text">
            <Breadcrumbs items={crumbs} />
            <div className="label-row">
              <TopicLabel category={pillar} />
              {sub ? (
                <Link className="sub-label" href={sub.path || `/topics/${sub.slug}`}>
                  {sub.name}
                </Link>
              ) : null}
              <FormatTag format={article.format} commercial={article.sponsorship?.status} />
            </div>
            {isPersonOpinion ? (
              <div className="opinion-head">
                <AuthorAvatar author={authors[0]} size={72} />
                <p className="meta">
                  <span>
                    {authors[0].name}
                    {authors[0].jobTitle ? `, ${authors[0].jobTitle}` : ''}
                  </span>
                </p>
              </div>
            ) : null}
            <h1>{article.title}</h1>
            <p className="standfirst">{article.standfirst}</p>
            <Byline article={article} authors={authors} />
          </div>
          {heroSrc && image ? (
            <figure className="article-hero">
              <Photo
                src={heroSrc}
                alt={image.alt}
                width={heroDims.width}
                height={heroDims.height}
                priority
                sizes="(min-width: 64rem) 640px, 100vw"
              />
              {image.caption && image.caption !== 'Photo on Pixabay' ? (
                <figcaption>
                  <span>{image.caption}</span>
                </figcaption>
              ) : null}
            </figure>
          ) : null}
        </header>
      </div>

      <div className={`container article-layout${showToc ? ' article-layout--wide-aside' : ''}`}>
        {showToc ? (
          <nav className="toc toc--sticky" aria-labelledby="toc-heading">
            <ReadingAids ids={toc.map((t) => t.id)} />
            <h2 id="toc-heading">In this {family === 'resource' ? 'guide' : 'article'}</h2>
            <ol>
              {toc.map((entry) => (
                <li key={entry.id} data-level={entry.level}>
                  <a href={`#${entry.id}`}>{entry.text}</a>
                </li>
              ))}
            </ol>
          </nav>
        ) : null}

        <div>
          {archived ? (
            <div className="notice" data-kind="archived" role="note">
              <strong>Archived</strong>
              <p>
                This piece is kept for reference and is no longer updated. Details may be out of
                date.
              </p>
            </div>
          ) : null}
          {article.format === 'breaking-news' && article.isDeveloping ? (
            <div className="notice" data-kind="developing" role="note">
              <strong>Developing story</strong>
              <p>
                We are updating this story as details are confirmed. Updates are noted at the end.
              </p>
            </div>
          ) : null}
          {recentCorrection ? (
            <div className="notice" data-kind="correction" role="note">
              <strong>
                {CORRECTION_LABEL[recentCorrection.kind ?? 'correction']},{' '}
                {formatDay(recentCorrection.date)}
              </strong>
              <p>{recentCorrection.note}</p>
            </div>
          ) : null}
          {disclosures.map((d) => (
            <div key={d.kind} className="notice" data-kind={d.kind} role="note">
              <strong>{d.title}</strong>
              <p>
                {d.body} {d.policyPath ? <Link href={d.policyPath}>Read the policy</Link> : null}
              </p>
            </div>
          ))}
          {family === 'software' ? (
            <div className="notice" role="note">
              <strong>How we evaluate software</strong>
              <p>
                We assess products against published criteria using vendor documentation, briefings
                and, where stated, hands-on testing. Vendors cannot pay for placement or for a
                better assessment. <Link href="/how-we-evaluate-software">Our method</Link>
              </p>
            </div>
          ) : null}

          <FormatPanels article={article} />

          {showTakeaways ? (
            <section className="takeaways" aria-labelledby="takeaways-heading">
              <h2 id="takeaways-heading">Key points</h2>
              <ul>
                {article.keyTakeaways!.map((t) => (
                  <li key={t.id ?? t.point}>{t.point}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <RichText
            data={article.body as LexicalDoc}
            insert={
              insideSrc && inside && midHeading
                ? { before: midHeading.id, node: <ArticlePhoto image={inside} src={insideSrc} /> }
                : undefined
            }
          />

          {article.format === 'research' && article.research?.methodologyDetails ? (
            <section
              id="methodology"
              style={{ marginTop: '3rem' }}
              aria-labelledby="methodology-heading"
            >
              <h2
                id="methodology-heading"
                style={{ fontSize: 'var(--step-2)', marginBottom: '1rem' }}
              >
                Methodology
              </h2>
              <RichText data={article.research.methodologyDetails as LexicalDoc} />
              {article.research.dataAvailability ? (
                <p className="meta" style={{ marginTop: '1rem' }}>
                  {article.research.dataAvailability}
                </p>
              ) : null}
            </section>
          ) : null}

          <div className="article-end">
            {article.updateLog?.length ? (
              <section className="corrections" aria-labelledby="updates-heading">
                <h2 id="updates-heading">Updates</h2>
                <ul>
                  {article.updateLog.map((u) => (
                    <li key={u.id ?? u.date}>
                      <strong>{formatDateTime(u.date)}.</strong> {u.note}
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            {corrections.length ? (
              <section className="corrections" aria-labelledby="corrections-heading">
                <h2 id="corrections-heading">Corrections and clarifications</h2>
                <ul>
                  {corrections.map((c) => (
                    <li key={c.id ?? c.date}>
                      <strong>
                        {CORRECTION_LABEL[c.kind ?? 'correction']}, {formatDay(c.date)}.
                      </strong>{' '}
                      {c.note}
                    </li>
                  ))}
                </ul>
                <p className="meta" style={{ marginTop: '0.75rem' }}>
                  <span>
                    See our <Link href="/corrections-policy">corrections policy</Link>.
                  </span>
                </p>
              </section>
            ) : null}

            {sources.length ? (
              <section className="sources" aria-labelledby="sources-heading">
                <h2 id="sources-heading">Sources</h2>
                <ol>
                  {sources.map((s) => {
                    const href = safeExternalUrl(s.url)
                    return (
                      <li key={s.id ?? s.title}>
                        {href ? (
                          <a href={href} rel="noopener">
                            {s.title}
                          </a>
                        ) : (
                          <span>{s.title}</span>
                        )}
                        {s.publisher ? `, ${s.publisher}` : ''}
                        <small>
                          {s.kind === 'primary'
                            ? 'Primary source'
                            : s.kind === 'independent'
                              ? 'Independent verification'
                              : s.kind === 'interview'
                                ? 'Interview'
                                : 'Background'}
                          {s.accessedOn ? `, accessed ${formatDay(s.accessedOn)}` : ''}
                        </small>
                      </li>
                    )
                  })}
                </ol>
              </section>
            ) : null}

            {tags.length || softwareCats.length || pillar ? (
              <section className="article-topics" aria-labelledby="topics-heading">
                <h2 id="topics-heading">Topics</h2>
                <ul className="tag-list">
                  {pillar ? (
                    <li>
                      <Link href={pillar.path || `/topics/${pillar.slug}`}>{pillar.name}</Link>
                    </li>
                  ) : null}
                  {sub ? (
                    <li>
                      <Link href={sub.path || `/topics/${sub.slug}`}>{sub.name}</Link>
                    </li>
                  ) : null}
                  {softwareCats.map((c) => (
                    <li key={`sc-${c.id}`}>
                      <Link href={c.path || `/software/${c.slug}`}>{c.name} software</Link>
                    </li>
                  ))}
                  {tags.map((t) => (
                    <li key={`t-${t.id}`}>
                      <Link href={t.path || `/tags/${t.slug}`}>{t.name}</Link>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}

            <Share url={url} title={article.title} />

            <section aria-label="About the authors" style={{ display: 'grid', gap: '1rem' }}>
              {authors.map((a) => (
                <div key={a.id} className="author-card">
                  <AuthorAvatar author={a} size={56} />
                  <div>
                    <h3>
                      <Link href={a.path || `/authors/${a.slug}`}>{a.name}</Link>
                    </h3>
                    {a.jobTitle ? <p className="meta">{a.jobTitle}</p> : null}
                    {a.shortBio ? <p>{a.shortBio}</p> : null}
                    {a.disclosures && family === 'opinion' ? (
                      <p>Disclosure: {a.disclosures}</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </section>

            <NewsletterInline settings={settings} source={article.path || 'article'} />
          </div>
        </div>

        <aside className="article-aside" aria-label="Related">
          {related.length ? (
            <div className="aside-box">
              <h2>Related coverage</h2>
              <div>
                {related.slice(0, 4).map((r) => (
                  <Story key={r.id} article={r} variant="compact" showStandfirst={false} />
                ))}
              </div>
            </div>
          ) : null}
          <AdSlot slot="article-rail" size="rectangle" />
        </aside>
      </div>

      {related.length > 4 ? (
        <section className="band band--surface" aria-labelledby="read-next">
          <div className="container">
            <h2 id="read-next" className="read-next">
              Read next
            </h2>
            <div className="grid grid--3">
              {related.slice(4, 7).map((r) => (
                <Story key={r.id} article={r} variant="card" showStandfirst={false} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </article>
  )
}
