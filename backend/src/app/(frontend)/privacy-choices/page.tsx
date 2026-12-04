import type { Metadata } from 'next'
import Link from 'next/link'

import { Breadcrumbs, PageHead } from '@/components/Common'
import { CookieSettingsButton } from '@/components/Consent'
import { InquiryForm } from '@/components/Forms'
import { buildMetadata } from '@/lib/seo'

export const revalidate = 600

export const metadata: Metadata = buildMetadata({
  title: 'Your privacy choices',
  description:
    'Change cookie settings, or ask MartechMatics to show, correct, delete or stop sharing your personal data.',
  path: '/privacy-choices',
})

const RIGHTS = [
  ['See your data', 'Ask what we hold about you and get a copy.'],
  ['Correct it', 'Ask us to fix details that are wrong or out of date.'],
  ['Delete it', 'Ask us to erase your data, unless the law requires us to keep it.'],
  ['Do not sell or share', 'Opt out of any sale or sharing of your data for advertising.'],
  ['Object or restrict', 'Object to a use of your data, or ask us to pause it.'],
  ['Withdraw consent', 'Turn off cookies or unsubscribe at any time.'],
]

export default function PrivacyChoicesPage() {
  return (
    <>
      <PageHead
        title="Your privacy choices"
        lede="Control cookies on this device, or send us a request about your personal data."
      >
        <Breadcrumbs items={[{ name: 'Your privacy choices', path: '/privacy-choices' }]} />
      </PageHead>
      <div className="container band">
        <ul className="rights-list">
          {RIGHTS.map(([title, text]) => (
            <li key={title}>
              <h2>{title}</h2>
              <p>{text}</p>
            </li>
          ))}
        </ul>
      </div>
      <div className="container band">
        <div className="grid grid--2">
          <section className="aside-box privacy-box">
            <h2>Cookies on this device</h2>
            <p>
              Optional cookies are off until you allow them. If your browser sends a Global Privacy
              Control signal, we treat it as an opt-out of sale and sharing.
            </p>
            <p>
              Turning analytics off also deletes the page views we recorded for this browser.
            </p>
            <p>
              <CookieSettingsButton className="btn" />
            </p>
            <p>
              More detail is in the <Link href="/privacy-policy">privacy policy</Link> and{' '}
              <Link href="/cookie-policy">cookie policy</Link>. To stop a newsletter, use the
              unsubscribe link in any issue.
            </p>
          </section>
          <section className="aside-box privacy-box" id="request">
            <h2>Send a privacy request</h2>
            <p>You do not need an account, and we will not treat you differently for asking.</p>
            <InquiryForm variant="privacy" />
          </section>
        </div>
      </div>
    </>
  )
}
