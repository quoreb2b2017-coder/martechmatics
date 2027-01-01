import { headers } from 'next/headers'

import {
  confirmExpiry,
  confirmationEmail,
  createToken,
  hashToken,
  isValidEmail,
  normalizeEmail,
  removeFromBrevo,
  syncToBrevo,
  unsubscribeTokenValid,
} from '@/lib/newsletter'
import { getPayloadClient } from '@/lib/payload'
import { PRIVACY_KINDS } from '@/lib/privacy'
import { clientKey, rateLimit } from '@/lib/rateLimit'
import { publicSiteUrl } from '@/lib/urls'

export type FormState = {
  /** What the reader typed, returned on errors so the form can show it again. */
  values?: Record<string, string>
  status: 'idle' | 'success' | 'error'
  message: string
  fieldErrors?: Record<string, string>
}

const GENERIC_SUBSCRIBE_SUCCESS =
  'Check your inbox. We sent a link to confirm your subscription. Nothing is sent until you confirm.'

function text(formData: FormData, key: string, max = 2000): string {
  const value = formData.get(key)
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

/* ------------------------------------------------------------------ */
/* Newsletter                                                          */
/* ------------------------------------------------------------------ */

async function subscribeImpl(_prev: FormState, formData: FormData): Promise<FormState> {
  // Bots fill the hidden field; humans never see it.
  if (text(formData, 'website')) return { status: 'success', message: GENERIC_SUBSCRIBE_SUCCESS }

  const requestHeaders = await headers()
  const limit = rateLimit(`subscribe:${clientKey(requestHeaders)}`, 5, 10 * 60 * 1000)
  if (!limit.ok) {
    return {
      status: 'error',
      message: `Too many attempts from this connection. Try again in ${limit.retryAfterSeconds} seconds.`,
    }
  }

  const email = normalizeEmail(text(formData, 'email', 254))
  if (!isValidEmail(email)) {
    return {
      status: 'error',
      message: 'Enter a valid email address, like name@company.com.',
      fieldErrors: { email: 'Enter a valid email address.' },
    }
  }

  const payload = await getPayloadClient()
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const available = settings.newsletters ?? []
  if (available.length === 0) {
    return {
      status: 'error',
      message: 'Newsletter signups are not open yet. Please try again soon.',
    }
  }

  const requested = formData.getAll('edition').map(String)
  let editions = available.filter((n) => requested.includes(n.key))
  if (editions.length === 0 && available.length === 1) editions = available
  if (editions.length === 0) {
    return {
      status: 'error',
      message: 'Choose at least one newsletter.',
      fieldErrors: { edition: 'Choose at least one newsletter.' },
    }
  }

  const partnerOffers = settings.partnerOffersEnabled
    ? formData.get('partnerOffers') === 'on'
    : false
  const newsletterText = `Send me ${editions.map((e) => `${e.name} (${e.frequency})`).join(' and ')} by email. I can unsubscribe at any time using the link in every issue. Privacy policy: ${publicSiteUrl()}/privacy-policy`
  const partnerOffersText = partnerOffers
    ? 'Also send me occasional messages about MartechMatics events and offers from partners. I can opt out at any time.'
    : ''

  const token = createToken()
  const now = new Date()
  const record = {
    email,
    status: 'pending' as const,
    editions: editions.map((e) => e.key),
    consent: {
      newsletterText,
      partnerOffers,
      partnerOffersText,
      signedUpAt: now.toISOString(),
      sourcePath: text(formData, 'source', 300) || '/',
      policyVersion: settings.consentPolicyVersion || '1',
    },
    confirmTokenHash: hashToken(token),
    confirmTokenExpiresAt: confirmExpiry(now),
  }

  const existing = await payload.find({
    collection: 'subscribers',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
  })
  const current = existing.docs[0]

  // Same response whether or not the address is already subscribed, so the
  // form cannot be used to find out who reads us.
  if (current?.status === 'confirmed')
    return { status: 'success', message: GENERIC_SUBSCRIBE_SUCCESS }

  if (current) {
    await payload.update({
      collection: 'subscribers',
      id: current.id,
      data: record,
      overrideAccess: true,
    })
  } else {
    await payload.create({ collection: 'subscribers', data: record, overrideAccess: true })
  }

  const confirmUrl = `${publicSiteUrl()}/newsletter/confirm?token=${encodeURIComponent(token)}`
  const message = confirmationEmail({
    confirmUrl,
    editions: editions.map((e) => `${e.name}, ${e.frequency.toLowerCase()}`),
    siteUrl: publicSiteUrl(),
  })
  if (!process.env.SMTP_HOST) {
    if (process.env.NODE_ENV === 'production') {
      payload.logger.error('Newsletter signup received but SMTP_HOST is not configured.')
      return {
        status: 'error',
        message: 'Newsletter signups are paused for maintenance. Please try again later.',
      }
    }
    // Local development: the console email adapter only logs the subject, so print the link.
    payload.logger.info(`[newsletter] Confirmation link for ${email}: ${confirmUrl}`)
  }
  try {
    await payload.sendEmail({
      to: email,
      subject: message.subject,
      html: message.html,
      text: message.text,
    })
  } catch (error) {
    payload.logger.error({ msg: 'Newsletter confirmation email failed', error: String(error) })
    return {
      status: 'error',
      message: 'We could not send the confirmation email. Please try again in a few minutes.',
    }
  }

  return { status: 'success', message: GENERIC_SUBSCRIBE_SUCCESS }
}

export async function confirmSubscription(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const token = text(formData, 'token', 200)
  if (!token)
    return {
      status: 'error',
      message: 'This confirmation link is incomplete. Copy the full link from the email.',
    }

  const payload = await getPayloadClient()
  const found = await payload.find({
    collection: 'subscribers',
    where: { confirmTokenHash: { equals: hashToken(token) } },
    limit: 1,
    overrideAccess: true,
  })
  const subscriber = found.docs[0]
  if (!subscriber) {
    return {
      status: 'error',
      message:
        'This link has already been used or is not valid. If you are not receiving the newsletter, sign up again.',
    }
  }
  if (subscriber.confirmTokenExpiresAt && new Date(subscriber.confirmTokenExpiresAt) < new Date()) {
    return {
      status: 'error',
      message: 'This link has expired. Sign up again and we will send a fresh one.',
    }
  }

  await payload.update({
    collection: 'subscribers',
    id: subscriber.id,
    data: {
      status: 'confirmed',
      confirmedAt: new Date().toISOString(),
      confirmTokenHash: null,
      confirmTokenExpiresAt: null,
    },
    overrideAccess: true,
  })

  try {
    const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    const keys = (subscriber.editions as string[] | null) ?? []
    const listIds = (settings.newsletters ?? [])
      .filter((n) => keys.includes(n.key) && n.espListId)
      .map((n) => Number(n.espListId))
      .filter((n) => Number.isFinite(n))
    if (await syncToBrevo(subscriber.email, listIds)) {
      await payload.update({
        collection: 'subscribers',
        id: subscriber.id,
        data: { espSyncedAt: new Date().toISOString() },
        overrideAccess: true,
      })
    }
  } catch (error) {
    payload.logger.error({ msg: 'Email platform sync failed', error: String(error) })
  }

  return {
    status: 'success',
    message: 'You are subscribed. The next issue will arrive on its usual schedule.',
  }
}

export async function unsubscribe(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = text(formData, 's', 40)
  const token = text(formData, 't', 64)
  if (!id || !token)
    return {
      status: 'error',
      message: 'This unsubscribe link is incomplete. Use the link at the bottom of any issue.',
    }

  const payload = await getPayloadClient()
  const subscriber = await payload.findByID({
    collection: 'subscribers',
    id,
    overrideAccess: true,
    disableErrors: true,
  })
  if (!subscriber || !unsubscribeTokenValid(subscriber.id, subscriber.email, token)) {
    return {
      status: 'error',
      message:
        'This unsubscribe link is not valid. Use the link at the bottom of any issue, or contact us.',
    }
  }

  await payload.update({
    collection: 'subscribers',
    id: subscriber.id,
    data: { status: 'unsubscribed', unsubscribedAt: new Date().toISOString() },
    overrideAccess: true,
  })
  try {
    const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
    const listIds = (settings.newsletters ?? [])
      .map((n) => Number(n.espListId))
      .filter((n) => Number.isFinite(n) && n > 0)
    await removeFromBrevo(subscriber.email, listIds)
  } catch (error) {
    payload.logger.error({ msg: 'Email platform unsubscribe failed', error: String(error) })
  }
  return { status: 'success', message: 'You are unsubscribed and will not receive further issues.' }
}

/* ------------------------------------------------------------------ */
/* Contact and advertising forms                                       */
/* ------------------------------------------------------------------ */

const INQUIRY_KINDS = [
  'tip',
  'correction',
  'removal',
  'advertising',
  'pitch',
  'general',
  ...PRIVACY_KINDS,
] as const
type InquiryKind = (typeof INQUIRY_KINDS)[number]

async function submitInquiryImpl(_prev: FormState, formData: FormData): Promise<FormState> {
  if (text(formData, 'website'))
    return { status: 'success', message: 'Thanks. Your message has reached the right team.' }

  const requestHeaders = await headers()
  const limit = rateLimit(`inquiry:${clientKey(requestHeaders)}`, 4, 15 * 60 * 1000)
  if (!limit.ok)
    return {
      status: 'error',
      message: `Too many messages from this connection. Try again in ${limit.retryAfterSeconds} seconds.`,
    }

  const kindValue = text(formData, 'kind', 20)
  const kind: InquiryKind = (INQUIRY_KINDS as readonly string[]).includes(kindValue)
    ? (kindValue as InquiryKind)
    : 'general'
  const name = text(formData, 'name', 120)
  const email = normalizeEmail(text(formData, 'email', 254))
  const organization = text(formData, 'organization', 160)
  const articleUrl = text(formData, 'articleUrl', 500)
  const message = text(formData, 'message', 6000)

  const privacy = kind.startsWith('privacy-')
  const fieldErrors: Record<string, string> = {}
  if (!name) fieldErrors.name = 'Enter your name.'
  if (!isValidEmail(email)) fieldErrors.email = 'Enter a valid email address.'
  if (!privacy && message.length < 20)
    fieldErrors.message = 'Add a little more detail so we can act on this (at least 20 characters).'
  if ((kind === 'correction' || kind === 'removal') && !articleUrl)
    fieldErrors.articleUrl = 'Link the page this is about.'
  if (Object.keys(fieldErrors).length)
    return { status: 'error', message: 'Check the highlighted fields.', fieldErrors }

  const labels: Record<InquiryKind, string> = {
    tip: 'News tip',
    correction: 'Correction request',
    removal: 'Removal or legal request',
    advertising: 'Advertising enquiry',
    pitch: 'Contributor pitch',
    general: 'General message',
    'privacy-access': 'Privacy request (access or copy)',
    'privacy-delete': 'Privacy request (delete)',
    'privacy-correct': 'Privacy request (correct)',
    'privacy-optout': 'Privacy request (do not sell or share)',
    'privacy-object': 'Privacy request (object or restrict)',
  }
  const subject = `${labels[kind]} from ${name}${organization ? `, ${organization}` : ''}`

  const payload = await getPayloadClient()
  await payload.create({
    collection: 'inquiries',
    data: {
      kind,
      subject,
      name,
      email,
      organization,
      articleUrl,
      message: message || 'No further details given.',
      status: 'new',
    },
    overrideAccess: true,
  })

  const notify = process.env.NOTIFY_EMAIL
  if (notify) {
    try {
      await payload.sendEmail({
        to: notify,
        replyTo: email,
        subject: `[MartechMatics] ${subject}`,
        text: `${labels[kind]}\n\nFrom: ${name} <${email}>\nOrganization: ${organization || 'not given'}\nPage: ${articleUrl || 'not given'}\n\n${message}`,
      })
    } catch (error) {
      payload.logger.error({ msg: 'Inquiry notification failed', error: String(error) })
    }
  }

  if (privacy)
    return {
      status: 'success',
      message:
        'Your request is recorded. We will reply to the email you gave, usually within 30 days, and may first ask you to confirm that the address is yours.',
    }

  const replies: Partial<Record<InquiryKind, string>> = {
    tip: 'Thanks. An editor reads every tip. If we follow up, we will contact you at the address you gave.',
    correction:
      'Thanks. An editor will review the page. If we correct it, the correction note will appear on the article.',
    removal:
      'Thanks. We review removal and legal requests against our corrections policy and will reply by email.',
    advertising:
      'Thanks. Our commercial team will reply by email. Advertising never affects editorial coverage.',
    pitch:
      'Thanks. Editors review pitches against our contributor guidelines and reply if it is a fit.',
    general: 'Thanks. Your message has reached the right team.',
  }
  return {
    status: 'success',
    message: replies[kind] ?? 'Thanks. Your message has reached the right team.',
  }
}

/* ------------------------------------------------------------------ */
/* Exported actions: errors echo back what the reader typed, because    */
/* React resets a form after its action runs.                           */
/* ------------------------------------------------------------------ */

function pick(formData: FormData, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map((k) => [k, text(formData, k, 6000)]))
}

export async function subscribeToNewsletter(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  const result = await subscribeImpl(prev, formData)
  return result.status === 'error' ? { ...result, values: pick(formData, ['email']) } : result
}

export async function submitInquiry(prev: FormState, formData: FormData): Promise<FormState> {
  const result = await submitInquiryImpl(prev, formData)
  return result.status === 'error'
    ? {
        ...result,
        values: pick(formData, ['kind', 'name', 'email', 'organization', 'articleUrl', 'message']),
      }
    : result
}
