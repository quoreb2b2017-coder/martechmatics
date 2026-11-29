import { describe, expect, it } from 'vitest'

import { articleJsonLd, serializeJsonLd } from '@/lib/jsonld'
import { hashToken, isValidEmail, tokensMatch, unsubscribeToken, unsubscribeTokenValid } from '@/lib/newsletter'
import { articlePath, pathForDoc, safeExternalUrl } from '@/lib/urls'

describe('urls', () => {
  it('builds article paths from the section', () => {
    expect(articlePath('demand-generation', 'mql-sql-framework')).toBe('/demand-generation/mql-sql-framework')
    expect(articlePath('not-a-section', 'x')).toBe('/news/x')
  })

  it('resolves paths for other collections', () => {
    expect(pathForDoc('glossary-terms', { slug: 'intent-data' })).toBe('/glossary/intent-data')
    expect(pathForDoc('vendors', { slug: 'acme' })).toBe('/software/vendors/acme')
    expect(pathForDoc('articles', { path: '/martech/a' })).toBe('/martech/a')
  })

  it('only lets http and https links through', () => {
    expect(safeExternalUrl('javascript:alert(1)')).toBeUndefined()
    expect(safeExternalUrl('https://example.com/a')).toBe('https://example.com/a')
    expect(safeExternalUrl('not a url')).toBeUndefined()
  })
})

describe('newsletter tokens', () => {
  it('stores only a hash and compares safely', () => {
    const hash = hashToken('abc')
    expect(hash).not.toContain('abc')
    expect(tokensMatch('abc', hash)).toBe(true)
    expect(tokensMatch('abd', hash)).toBe(false)
  })

  it('signs unsubscribe links per subscriber', () => {
    const token = unsubscribeToken(7, 'a@b.com')
    expect(unsubscribeTokenValid(7, 'a@b.com', token)).toBe(true)
    expect(unsubscribeTokenValid(8, 'a@b.com', token)).toBe(false)
    expect(unsubscribeTokenValid(7, 'c@b.com', token)).toBe(false)
  })

  it('validates email addresses', () => {
    expect(isValidEmail('name@company.com')).toBe(true)
    expect(isValidEmail('name@company')).toBe(false)
    expect(isValidEmail('no spaces@x.com')).toBe(false)
  })
})

describe('structured data', () => {
  it('describes a sponsored analysis without inventing ratings', () => {
    const json = articleJsonLd(
      {
        id: 1,
        title: 'A headline',
        standfirst: 'Summary',
        format: 'analysis',
        path: '/martech/a-headline',
        publishedAt: '2026-10-01T00:00:00.000Z',
        sponsorship: { status: 'sponsored', sponsorName: 'Acme' },
      } as never,
      [],
      null,
    )
    expect(json['@type']).toBe('AnalysisNewsArticle')
    expect(json.sponsor).toEqual({ '@type': 'Organization', name: 'Acme' })
    expect(JSON.stringify(json)).not.toMatch(/rating/i)
  })

  it('escapes markup when serialized', () => {
    expect(serializeJsonLd({ a: '</script><script>' })).not.toContain('</script>')
  })
})
