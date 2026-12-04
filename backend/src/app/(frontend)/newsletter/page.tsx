import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs, PageHead } from '@/components/Common'
import { NewsletterBlock } from '@/components/Newsletter'
import { formatDay } from '@/lib/dates'
import { getNewsletterIssues, getSiteSettings } from '@/lib/queries'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600

export const metadata: Metadata = buildMetadata({
  title: 'Newsletters',
  description:
    'Subscribe to the MartechMatics briefing: a curated read on what changed in marketing technology and what it means for B2B teams.',
  path: '/newsletter',
})

export default async function NewsletterPage() {
  const [settings, issues] = await Promise.all([getSiteSettings(), getNewsletterIssues()])

  return (
    <>
      <PageHead
        title="Newsletters"
        image={(await getSiteSettings()).pageImages?.newsletter}
        lede="What you get, how often, and how to leave. We confirm every signup by email before sending anything."
      >
        <Breadcrumbs items={[{ name: 'Newsletters', path: '/newsletter' }]} />
      </PageHead>
      <div className="container band">
        <NewsletterBlock settings={settings} source="/newsletter" />
      </div>
      <div className="container band">
        <div className="grid grid--2">
          <div className="aside-box">
            <h2>How it works</h2>
            <ul className="link-list">
              <li>
                <span className="link-list__item">
                  You enter your email and we send a confirmation link. Nothing else arrives until
                  you click it.
                </span>
              </li>
              <li>
                <span className="link-list__item">
                  Every issue has a one-click unsubscribe link at the bottom.
                </span>
              </li>
              <li>
                <span className="link-list__item">
                  We store your address, the newsletters you chose and the wording you agreed to.
                  See the <Link href="/privacy-policy">privacy policy</Link>.
                </span>
              </li>
            </ul>
          </div>
          {issues.length ? (
            <div className="aside-box">
              <h2>Past issues</h2>
              <ul className="link-list">
                {issues.map((i) => (
                  <li key={i.id}>
                    <Link href={i.path || `/newsletter/${i.slug}`}>
                      {i.title}{' '}
                      <span className="meta" style={{ display: 'inline' }}>
                        {formatDay(i.issueDate, true)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </div>
    </>
  )
}
