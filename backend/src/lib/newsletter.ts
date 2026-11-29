import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * Newsletter tokens. The raw token only ever exists in the email we send;
 * the database stores an HMAC of it, so a database leak cannot be used to
 * confirm or unsubscribe anyone.
 */

const TOKEN_TTL_HOURS = 72

function secret(): string {
  const value = process.env.NEWSLETTER_TOKEN_SECRET || process.env.PAYLOAD_SECRET
  if (!value) throw new Error('NEWSLETTER_TOKEN_SECRET (or PAYLOAD_SECRET) must be set.')
  return value
}

export function createToken(): string {
  return randomBytes(24).toString('base64url')
}

export function hashToken(token: string): string {
  return createHmac('sha256', secret()).update(token).digest('hex')
}

export function tokensMatch(token: string, hash: string): boolean {
  const a = Buffer.from(hashToken(token), 'hex')
  const b = Buffer.from(hash, 'hex')
  return a.length === b.length && timingSafeEqual(a, b)
}

/**
 * Stateless unsubscribe token: an HMAC of the subscriber id and email. It can
 * be generated for any send without storing anything extra.
 */
export function unsubscribeToken(id: number | string, email: string): string {
  return createHmac('sha256', secret())
    .update(`unsubscribe:${id}:${email}`)
    .digest('base64url')
    .slice(0, 32)
}

export function unsubscribeUrl(siteUrl: string, id: number | string, email: string): string {
  return `${siteUrl}/newsletter/unsubscribe?s=${encodeURIComponent(String(id))}&t=${unsubscribeToken(id, email)}`
}

export function unsubscribeTokenValid(id: number | string, email: string, token: string): boolean {
  const expected = Buffer.from(unsubscribeToken(id, email))
  const given = Buffer.from(token)
  return expected.length === given.length && timingSafeEqual(expected, given)
}

export function confirmExpiry(from = new Date()): string {
  return new Date(from.getTime() + TOKEN_TTL_HOURS * 60 * 60 * 1000).toISOString()
}

export function isValidEmail(value: string): boolean {
  if (value.length > 254) return false
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)
}

export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase()
}

/* Email content --------------------------------------------------------- */

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string,
  )

export function confirmationEmail(args: {
  confirmUrl: string
  editions: string[]
  siteUrl: string
}) {
  const list = args.editions.map((e) => `<li>${escape(e)}</li>`).join('')
  const html = `<!doctype html><html><body style="margin:0;padding:24px;background:#f4f6fa;font-family:Arial,Helvetica,sans-serif;color:#14172a">
<table role="presentation" width="100%" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px">
<tr><td>
<p style="margin:0 0 4px;font-size:20px;font-weight:bold">MartechMatics</p>
<h1 style="font-size:22px;line-height:1.3;margin:20px 0 12px">Confirm your subscription</h1>
<p style="font-size:16px;line-height:1.55;margin:0 0 12px">You asked to receive:</p>
<ul style="font-size:16px;line-height:1.55;margin:0 0 20px;padding-left:20px">${list}</ul>
<p style="margin:0 0 24px"><a href="${escape(args.confirmUrl)}" style="display:inline-block;background:#2b3bd6;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">Confirm subscription</a></p>
<p style="font-size:14px;line-height:1.5;color:#5e6483;margin:0 0 8px">This link works for 72 hours. If you did not sign up, ignore this email and you will not hear from us again.</p>
<p style="font-size:14px;line-height:1.5;color:#5e6483;margin:0">${escape(args.siteUrl)}</p>
</td></tr></table></body></html>`
  const text = `Confirm your MartechMatics subscription\n\nYou asked to receive:\n${args.editions.map((e) => `- ${e}`).join('\n')}\n\nConfirm here: ${args.confirmUrl}\n\nThis link works for 72 hours. If you did not sign up, ignore this email.`
  return { subject: 'Confirm your MartechMatics subscription', html, text }
}

/* Email platform sync ---------------------------------------------------- */

/**
 * Adds a confirmed subscriber to Brevo lists. Runs only when BREVO_API_KEY is
 * set and each edition has a list id. Failures are logged and retried by an
 * editor from the subscriber record; they never block confirmation.
 */
export async function syncToBrevo(email: string, listIds: number[]): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY
  if (!apiKey || listIds.length === 0) return false
  const response = await fetch('https://api.brevo.com/v3/contacts', {
    method: 'POST',
    headers: { 'api-key': apiKey, 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ email, listIds, updateEnabled: true }),
    signal: AbortSignal.timeout(8000),
  })
  return response.ok || response.status === 204
}

export async function removeFromBrevo(email: string, listIds: number[]): Promise<boolean> {
  const apiKey = process.env.BREVO_API_KEY
  if (!apiKey || listIds.length === 0) return false
  const results = await Promise.all(
    listIds.map((id) =>
      fetch(`https://api.brevo.com/v3/contacts/lists/${id}/contacts/remove`, {
        method: 'POST',
        headers: { 'api-key': apiKey, 'content-type': 'application/json' },
        body: JSON.stringify({ emails: [email] }),
        signal: AbortSignal.timeout(8000),
      }).then((r) => r.ok),
    ),
  )
  return results.every(Boolean)
}
