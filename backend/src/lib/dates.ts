/**
 * Date display. Timestamps render in one newsroom time zone so "published"
 * and "updated" times are comparable across readers.
 */
export const NEWSROOM_TIME_ZONE = process.env.NEXT_PUBLIC_NEWSROOM_TZ || 'America/New_York'
export const NEWSROOM_TZ_LABEL = process.env.NEXT_PUBLIC_NEWSROOM_TZ_LABEL || 'ET'

const dayFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: NEWSROOM_TIME_ZONE,
  year: 'numeric',
  month: 'long',
  day: 'numeric',
})

const shortDayFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: NEWSROOM_TIME_ZONE,
  year: 'numeric',
  month: 'short',
  day: 'numeric',
})

const timeFormat = new Intl.DateTimeFormat('en-US', {
  timeZone: NEWSROOM_TIME_ZONE,
  hour: 'numeric',
  minute: '2-digit',
})

function toDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

export function formatDay(value: string | Date | null | undefined, short = false): string {
  const date = toDate(value)
  return date ? (short ? shortDayFormat : dayFormat).format(date) : ''
}

export function formatDateTime(value: string | Date | null | undefined): string {
  const date = toDate(value)
  if (!date) return ''
  return `${dayFormat.format(date)}, ${timeFormat.format(date).replace('AM', 'a.m.').replace('PM', 'p.m.')} ${NEWSROOM_TZ_LABEL}`
}

/**
 * Show an "Updated" date only for substantive updates made at least an hour
 * after publication; quick fixes right after going live are not news.
 */
export function shouldShowUpdated(publishedAt?: string | null, updatedAt?: string | null): boolean {
  const pub = toDate(publishedAt)
  const upd = toDate(updatedAt)
  if (!pub || !upd) return false
  return upd.getTime() - pub.getTime() > 60 * 60 * 1000
}

export function isoDate(value: string | Date | null | undefined): string | undefined {
  return toDate(value)?.toISOString()
}

/** True when the date falls within the last `days` days. */
export function isWithinDays(value: string | Date | null | undefined, days: number): boolean {
  const date = toDate(value)
  return !!date && Date.now() - date.getTime() < days * 24 * 60 * 60 * 1000
}
