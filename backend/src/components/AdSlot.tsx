import { getSiteSettings } from '@/lib/queries'

import { AdFrame } from './Consent'

/**
 * A labeled advertising slot with reserved space (no layout shift). Renders
 * nothing unless an administrator has turned ads on in Site settings.
 */
export async function AdSlot({
  slot,
  size = 'leaderboard',
}: {
  slot: string
  size?: 'leaderboard' | 'rectangle'
}) {
  const settings = await getSiteSettings()
  if (!settings.adsEnabled) return null
  return <AdFrame slot={slot} size={size} script={settings.adProviderScript} />
}
