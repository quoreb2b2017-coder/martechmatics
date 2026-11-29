import type { Metadata } from 'next'
import Link from 'next/link'

import { ConfirmForm } from '@/components/Forms'

export const metadata: Metadata = {
  title: 'Confirm your subscription',
  robots: { index: false, follow: false },
}

/**
 * Confirmation needs a click, not just a visit, because email security
 * scanners open links automatically and would otherwise confirm on the
 * reader's behalf.
 */
export default async function ConfirmPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>
}) {
  const { token = '' } = await searchParams
  return (
    <div className="container not-found">
      <h1 style={{ fontSize: 'var(--step-4)' }}>Confirm your subscription</h1>
      {token ? (
        <>
          <p>One more step. Press the button to start receiving the newsletters you chose.</p>
          <ConfirmForm token={token} />
        </>
      ) : (
        <p>
          This link is missing its confirmation code. Open the link from the email again, or{' '}
          <Link href="/newsletter">sign up again</Link>.
        </p>
      )}
    </div>
  )
}
