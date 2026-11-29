import { describe, expect, it } from 'vitest'

import { createHeadingIdFactory, extractToc, lexicalToPlainText, readingTimeMinutes, slugify, truncate } from '@/lib/text'
import { markdownToLexical, parseFrontMatter } from '@/seed/markdown'

describe('slugify', () => {
  it('makes URL-safe slugs', () => {
    expect(slugify('ABM & Intent: What’s Next?')).toBe('abm-and-intent-what-s-next')
    expect(slugify('  Crème brûlée  ')).toBe('creme-brulee')
  })
})

describe('reading time', () => {
  it('rounds to whole minutes with a one minute floor', () => {
    expect(readingTimeMinutes('')).toBe(0)
    expect(readingTimeMinutes('word')).toBe(1)
    expect(readingTimeMinutes(Array(1150).fill('w').join(' '))).toBe(5)
  })
})

describe('headings and table of contents', () => {
  const doc = markdownToLexical('## Intro\n\nText\n\n### Detail\n\nMore\n\n## Intro\n\nAgain')

  it('extracts h2 and h3 with unique ids', () => {
    expect(extractToc(doc as never)).toEqual([
      { id: 'intro', text: 'Intro', level: 2 },
      { id: 'detail', text: 'Detail', level: 3 },
      { id: 'intro-2', text: 'Intro', level: 2 },
    ])
  })

  it('produces the same ids as the renderer factory', () => {
    const next = createHeadingIdFactory()
    expect([next('Intro'), next('Detail'), next('Intro')]).toEqual(['intro', 'detail', 'intro-2'])
  })
})

describe('markdown seed converter', () => {
  it('parses front matter with lists and quoted values', () => {
    const { data, body } = parseFrontMatter("---\ntitle: 'Hello'\ntags:\n  - A\n  - B\n---\nBody")
    expect(data.title).toBe("'Hello'")
    expect(data.tags).toEqual(['A', 'B'])
    expect(body).toBe('Body')
  })

  it('converts lists, tables, callouts and inline formatting', () => {
    const doc = markdownToLexical('Some **bold** and [a link](/about).\n\n- one\n- two\n\n- [ ] check\n\n| A | B |\n| --- | --- |\n| 1 | 2 |\n\n:::tip Title\nBody text\n:::') as {
      root: { children: Array<{ type: string; listType?: string; fields?: { blockType: string } }> }
    }
    const types = doc.root.children.map((c) => c.listType ?? c.fields?.blockType ?? c.type)
    expect(types).toEqual(['paragraph', 'bullet', 'check', 'table', 'callout'])
    expect(lexicalToPlainText(doc as never)).toContain('Body text')
  })
})

describe('truncate', () => {
  it('cuts at a word boundary', () => {
    expect(truncate('The quick brown fox jumps over the lazy dog', 20)).toBe('The quick brown fox…')
    expect(truncate('short', 20)).toBe('short')
  })
})
