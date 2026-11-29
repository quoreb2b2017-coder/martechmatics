/**
 * Text helpers shared by the CMS and the frontend: slugs, reading time and
 * table-of-contents extraction from Lexical rich text.
 */

export function slugify(input: string): string {
  return input
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96)
    .replace(/-+$/g, '')
}

export const WORDS_PER_MINUTE = 230

export function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).length
}

export function readingTimeMinutes(text: string): number {
  const words = countWords(text)
  if (words === 0) return 0
  return Math.max(1, Math.round(words / WORDS_PER_MINUTE))
}

/* ------------------------------------------------------------------ */
/* Lexical traversal                                                   */
/* ------------------------------------------------------------------ */

type LexicalNode = {
  type?: string
  tag?: string
  text?: string
  children?: LexicalNode[]
  fields?: Record<string, unknown>
}

export type LexicalDoc = { root?: LexicalNode } | null | undefined

export function nodeText(node: LexicalNode): string {
  if (typeof node.text === 'string') return node.text
  return (node.children ?? []).map(nodeText).join('')
}

/** Plain text of a Lexical document, including text inside custom blocks. */
export function lexicalToPlainText(doc: LexicalDoc): string {
  if (!doc?.root) return ''
  const parts: string[] = []
  const walk = (node: LexicalNode) => {
    if (node.type === 'block' && node.fields) {
      for (const value of Object.values(node.fields)) {
        if (typeof value === 'string' && value.length > 1 && !/^[a-z0-9-]+$/.test(value))
          parts.push(value)
      }
    }
    if (typeof node.text === 'string') parts.push(node.text)
    node.children?.forEach(walk)
    if (['paragraph', 'heading', 'listitem', 'quote'].includes(node.type ?? '')) parts.push('\n')
  }
  walk(doc.root)
  return parts
    .join(' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim()
}

export type TocEntry = { id: string; text: string; level: 2 | 3 }

/**
 * Creates a stateful id generator. The table of contents and the heading
 * renderer each create one and walk headings in document order, so the ids
 * they produce always match.
 */
export function createHeadingIdFactory() {
  const seen = new Map<string, number>()
  return (text: string): string => {
    const base = slugify(text) || 'section'
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count === 0 ? base : `${base}-${count + 1}`
  }
}

export function extractToc(doc: LexicalDoc): TocEntry[] {
  if (!doc?.root) return []
  const nextId = createHeadingIdFactory()
  const entries: TocEntry[] = []
  const walk = (node: LexicalNode) => {
    if (node.type === 'heading' && (node.tag === 'h2' || node.tag === 'h3')) {
      const text = nodeText(node).trim()
      if (text) entries.push({ id: nextId(text), text, level: node.tag === 'h2' ? 2 : 3 })
      return
    }
    node.children?.forEach(walk)
  }
  walk(doc.root)
  return entries
}

/** True when any link in the document is marked as an affiliate or paid link. */
export function hasSponsoredLinks(doc: LexicalDoc): boolean {
  if (!doc?.root) return false
  let found = false
  const walk = (node: LexicalNode) => {
    if (found) return
    if ((node.type === 'link' || node.type === 'autolink') && node.fields?.sponsored === true) {
      found = true
      return
    }
    node.children?.forEach(walk)
  }
  walk(doc.root)
  return found
}

/** Shortens text at a word boundary without cutting mid-word. */
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  const cut = text.slice(0, max - 1)
  // If the cut already ends on a word boundary, keep every word in it.
  if (/\s/.test(text[max - 1] ?? '')) return `${cut.replace(/[\s,.;:]+$/, '')}…`
  const lastSpace = cut.lastIndexOf(' ')
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).replace(/[\s,.;:]+$/, '')}…`
}
