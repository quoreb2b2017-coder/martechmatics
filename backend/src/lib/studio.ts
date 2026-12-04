import type { FormatKey } from './constants'

/** Formats AI may draft. News, interviews, case studies and research need real reporting. */
export const STUDIO_FORMATS = [
  'guide',
  'explainer',
  'playbook',
  'framework',
  'checklist',
  'analysis',
] as const satisfies readonly FormatKey[]

/** Formats automation may publish: none of them needs a named editor. */
export const AUTO_FORMATS = ['guide', 'explainer', 'playbook', 'framework'] as const

export const STUDIO_TONES = {
  professional: {
    label: 'Professional',
    prompt: 'Authoritative and informative, formal but engaging.',
  },
  casual: {
    label: 'Conversational',
    prompt: 'Friendly and plain-spoken, easy for a non-specialist.',
  },
  seo: {
    label: 'SEO focused',
    prompt:
      'Clear and direct. Answer the search intent early, use the keywords naturally and keep paragraphs short.',
  },
} as const

export const QUEUE_STATUSES = {
  queued: 'Queued',
  processing: 'Generating',
  done: 'Draft ready',
  failed: 'Failed',
} as const

/** Problems that make a generated draft unusable. Empty means it passes. */
export function draftProblems(d: { title: string; standfirst: string; body: string }): string[] {
  const problems: string[] = []
  const words = d.body.split(/\s+/).filter(Boolean).length
  const headings = (d.body.match(/^## /gm) ?? []).length
  if (!d.title.trim()) problems.push('The title is empty.')
  if (d.title.length > 140) problems.push('The title is longer than 140 characters.')
  if (!d.standfirst.trim()) problems.push('The standfirst is empty.')
  if (d.standfirst.length > 320) problems.push('The standfirst is longer than 320 characters.')
  if (words < 600) problems.push(`The body has ${words} words. Write at least 700.`)
  if (headings < 3) problems.push('Use at least three "## " headings.')
  return problems
}

/** Removes links the model was told not to write, keeping their text. */
export function stripLinks(markdown: string): string {
  return markdown.replace(/!?\[([^\]]+)\]\([^)]*\)/g, '$1')
}

export function channelOf(utmSource: string, utmMedium: string, referrerHost: string): string {
  const utm = `${utmSource} ${utmMedium}`.toLowerCase()
  const host = referrerHost.toLowerCase()
  const social =
    /(facebook|instagram|linkedin|lnkd|twitter|youtube|reddit|threads|bsky|(^|\.)x\.com|(^|\.)t\.co$)/
  if (/email|newsletter/.test(utm)) return 'Email'
  if (/cpc|ppc|paid|display/.test(utm)) return 'Paid'
  if (social.test(utm) || social.test(host)) return 'Social'
  if (/(^|\.)(google|bing|duckduckgo|yahoo|baidu|ecosia)\./.test(host)) return 'Search'
  if (utm.trim()) return 'Campaign'
  return host ? 'Referral' : 'Direct'
}

export function deviceOf(userAgent: string): 'Mobile' | 'Tablet' | 'Desktop' | null {
  if (!userAgent || /bot|crawl|spider|slurp|preview|headless|lighthouse/i.test(userAgent))
    return null
  if (/ipad|tablet|android(?!.*mobile)/i.test(userAgent)) return 'Tablet'
  return /mobi|iphone|android/i.test(userAgent) ? 'Mobile' : 'Desktop'
}
