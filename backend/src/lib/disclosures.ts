import { FORMATS, type FormatKey } from './constants'
import { hasSponsoredLinks, type LexicalDoc } from './text'

export type DisclosureKind =
  'sponsored' | 'partner' | 'affiliate' | 'opinion' | 'contributor' | 'ai-assisted'

export type Disclosure = {
  kind: DisclosureKind
  title: string
  body: string
  policyPath?: string
}

export type DisclosureInput = {
  format?: FormatKey | null
  sponsorship?: {
    status?: string | null
    sponsorName?: string | null
    disclosureText?: string | null
  } | null
  affiliate?: { hasAffiliateLinks?: boolean | null; note?: string | null } | null
  aiAssistance?: { used?: boolean | null; description?: string | null } | null
  body?: LexicalDoc
}

/**
 * Decides which disclosure notices a piece needs. Commercial disclosures are
 * derived from structured fields and from the links in the body, so a writer
 * cannot add an affiliate link without the notice appearing.
 */
export function getDisclosures(input: DisclosureInput): Disclosure[] {
  const out: Disclosure[] = []
  const status = input.sponsorship?.status ?? 'none'
  const sponsor = input.sponsorship?.sponsorName?.trim()

  if (status === 'sponsored') {
    out.push({
      kind: 'sponsored',
      title: sponsor ? `Sponsored by ${sponsor}` : 'Sponsored content',
      body:
        input.sponsorship?.disclosureText?.trim() ||
        'This content was paid for by the sponsor named above. It was produced to our sponsored content standards and is labeled separately from our editorial coverage. The newsroom did not report or edit it as news.',
      policyPath: '/sponsored-content-policy',
    })
  } else if (status === 'partner') {
    out.push({
      kind: 'partner',
      title: sponsor ? `Produced in partnership with ${sponsor}` : 'Partner content',
      body:
        input.sponsorship?.disclosureText?.trim() ||
        'This piece was produced with support from the partner named above. Our editors kept final control over what was published.',
      policyPath: '/sponsored-content-policy',
    })
  }

  if (input.affiliate?.hasAffiliateLinks || hasSponsoredLinks(input.body)) {
    out.push({
      kind: 'affiliate',
      title: 'Affiliate links',
      body:
        input.affiliate?.note?.trim() ||
        'Some links on this page are affiliate links. If you buy through them we may earn a commission, at no extra cost to you. Commissions never decide what we cover or how we assess a product.',
      policyPath: '/affiliate-disclosure',
    })
  }

  if (input.format === 'opinion') {
    out.push({
      kind: 'opinion',
      title: 'Opinion',
      body: 'This is an opinion piece. The views are the author’s own and are labeled separately from our reporting and analysis.',
      policyPath: '/editorial-standards',
    })
  } else if (input.format === 'expert-contribution') {
    out.push({
      kind: 'contributor',
      title: 'Expert contribution',
      body: 'Written by an outside contributor and edited to our standards. Contributors disclose relevant commercial interests, which are listed in their biography.',
      policyPath: '/contributor-guidelines',
    })
  }

  if (input.aiAssistance?.used) {
    out.push({
      kind: 'ai-assisted',
      title: 'How this was produced',
      body:
        input.aiAssistance.description?.trim() ||
        'AI tools assisted with parts of the production of this piece. Editors verified every factual claim and reviewed the final text.',
      policyPath: '/editorial-standards#ai-assisted-production',
    })
  }

  return out
}

export function isCommercial(disclosures: Disclosure[]): boolean {
  return disclosures.some(
    (d) => d.kind === 'sponsored' || d.kind === 'partner' || d.kind === 'affiliate',
  )
}

export function formatLabel(format?: FormatKey | null): string {
  return format ? FORMATS[format].label : 'Article'
}
