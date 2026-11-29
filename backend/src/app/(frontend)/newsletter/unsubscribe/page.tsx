import type { Metadata } from 'next'
import Link from 'next/link'

import { UnsubscribeForm } from '@/components/Forms'

export const metadata: Metadata = { title: 'Unsubscribe', robots: { index: false, follow: false } }

export default async function UnsubscribePage({
  searchParams,
}: {
  searchParams: Promise<{ s?: string; t?: string }>
}) {
  const { s = '', t = '' } = await searchParams
  return (
    <div className="container not-found">
      <h1 style={{ fontSize: 'var(--step-4)' }}>Unsubscribe</h1>
      {s && t ? (
        <>
          <p>Press the button to stop all MartechMatics newsletters to this address.</p>
          <UnsubscribeForm s={s} t={t} />
        </>
      ) : (
        <p>
          Use the unsubscribe link at the bottom of any issue. If that does not work,{' '}
          <Link href="/contact">contact us</Link> and we will remove you.
        </p>
      )}
    </div>
  )
}
