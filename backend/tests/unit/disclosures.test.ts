import { describe, expect, it } from 'vitest'

import { getDisclosures, isCommercial } from '@/lib/disclosures'

const bodyWithLink = (sponsored: boolean) => ({
  root: {
    children: [{ type: 'paragraph', children: [{ type: 'link', fields: { url: 'https://example.com', sponsored }, children: [{ type: 'text', text: 'x' }] }] }],
  },
})

describe('disclosures', () => {
  it('adds nothing to a plain editorial piece', () => {
    expect(getDisclosures({ format: 'guide', sponsorship: { status: 'none' } })).toEqual([])
  })

  it('labels sponsored content with the sponsor name', () => {
    const [d] = getDisclosures({ format: 'guide', sponsorship: { status: 'sponsored', sponsorName: 'Acme' } })
    expect(d.kind).toBe('sponsored')
    expect(d.title).toBe('Sponsored by Acme')
  })

  it('turns on the affiliate notice when the body has a paid link, even if the checkbox is off', () => {
    const kinds = getDisclosures({ format: 'guide', affiliate: { hasAffiliateLinks: false }, body: bodyWithLink(true) }).map((d) => d.kind)
    expect(kinds).toContain('affiliate')
  })

  it('does not flag ordinary links', () => {
    expect(getDisclosures({ format: 'guide', body: bodyWithLink(false) })).toEqual([])
  })

  it('labels opinion and AI assistance', () => {
    const kinds = getDisclosures({ format: 'opinion', aiAssistance: { used: true } }).map((d) => d.kind)
    expect(kinds).toEqual(['opinion', 'ai-assisted'])
  })

  it('knows which disclosures are commercial', () => {
    expect(isCommercial(getDisclosures({ sponsorship: { status: 'partner', sponsorName: 'Acme' } }))).toBe(true)
    expect(isCommercial(getDisclosures({ format: 'opinion' }))).toBe(false)
  })
})
