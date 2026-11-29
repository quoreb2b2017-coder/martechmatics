/**
 * A small Markdown to Lexical converter for seed content. Supports what the
 * starter content uses and nothing more:
 *
 *   ## and ### headings, paragraphs, - lists, 1. lists, - [ ] checklists,
 *   | tables |, **bold**, *italic*, [links](url), and callouts:
 *
 *   :::tip Optional title
 *   Body text
 *   :::
 *
 * Front matter is a simple "key: value" block with "- item" lists.
 */

type Json = Record<string, unknown>

export type FrontMatter = Record<string, string | string[]>

export function parseFrontMatter(source: string): { data: FrontMatter; body: string } {
  const match = source.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/)
  if (!match) return { data: {}, body: source }
  const data: FrontMatter = {}
  let currentKey: string | null = null
  for (const line of match[1].split('\n')) {
    const item = line.match(/^\s+-\s+(.*)$/)
    if (item && currentKey) {
      const existing = data[currentKey]
      data[currentKey] = [...(Array.isArray(existing) ? existing : []), item[1].trim()]
      continue
    }
    const kv = line.match(/^([A-Za-z][\w-]*):\s*(.*)$/)
    if (kv) {
      currentKey = kv[1]
      data[currentKey] = kv[2].trim() === '' ? [] : kv[2].trim()
    }
  }
  return { data, body: match[2] }
}

const FORMAT_BOLD = 1
const FORMAT_ITALIC = 2

function textNode(text: string, format = 0): Json {
  return { type: 'text', text, format, detail: 0, mode: 'normal', style: '', version: 1 }
}

/** Parses inline **bold**, *italic* and [links](url). */
export function inline(source: string): Json[] {
  const nodes: Json[] = []
  const pattern = /(\*\*[^*]+\*\*|\*[^*]+\*|\[[^\]]+\]\([^)]+\))/g
  let last = 0
  for (const match of source.matchAll(pattern)) {
    const index = match.index ?? 0
    if (index > last) nodes.push(textNode(source.slice(last, index)))
    const token = match[0]
    if (token.startsWith('**')) nodes.push(textNode(token.slice(2, -2), FORMAT_BOLD))
    else if (token.startsWith('[')) {
      const [, label, url] = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/) ?? []
      nodes.push({
        type: 'link',
        version: 3,
        direction: 'ltr',
        format: '',
        indent: 0,
        fields: { linkType: 'custom', url, newTab: false, sponsored: false },
        children: [textNode(label)],
      })
    } else nodes.push(textNode(token.slice(1, -1), FORMAT_ITALIC))
    last = index + token.length
  }
  if (last < source.length) nodes.push(textNode(source.slice(last)))
  return nodes
}

const block = (type: string, children: Json[], extra: Json = {}): Json => ({
  type,
  version: 1,
  direction: 'ltr',
  format: '',
  indent: 0,
  children,
  ...extra,
})

const paragraph = (text: string) =>
  block('paragraph', inline(text), { textFormat: 0, textStyle: '' })

let blockCounter = 0
const blockId = () => `seed${(++blockCounter).toString(16).padStart(8, '0')}`

export function markdownToLexical(markdown: string): Json {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n')
  const children: Json[] = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i++
      continue
    }

    const heading = line.match(/^(#{2,4})\s+(.*)$/)
    if (heading) {
      children.push(block('heading', inline(heading[2].trim()), { tag: `h${heading[1].length}` }))
      i++
      continue
    }

    const callout = line.match(/^:::(note|tip|definition|caution)\s*(.*)$/)
    if (callout) {
      const body: string[] = []
      i++
      while (i < lines.length && lines[i].trim() !== ':::') body.push(lines[i++])
      i++
      children.push({
        type: 'block',
        version: 2,
        format: '',
        fields: {
          id: blockId(),
          blockName: '',
          blockType: 'callout',
          variant: callout[1],
          title: callout[2].trim() || undefined,
          body: body.join('\n').trim(),
        },
      })
      continue
    }

    if (/^\|/.test(line)) {
      const rows: string[][] = []
      while (i < lines.length && /^\|/.test(lines[i])) {
        const cells = lines[i]
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim())
        if (!cells.every((c) => /^:?-{3,}:?$/.test(c))) rows.push(cells)
        i++
      }
      children.push(
        block(
          'table',
          rows.map((cells, r) =>
            block(
              'tablerow',
              cells.map((cell) =>
                block('tablecell', [paragraph(cell)], {
                  headerState: r === 0 ? 1 : 0,
                  colSpan: 1,
                  rowSpan: 1,
                  backgroundColor: null,
                }),
              ),
            ),
          ),
          { colWidths: rows[0]?.map(() => 160) },
        ),
      )
      continue
    }

    const isCheck = /^- \[( |x)\] /.test(line)
    const isBullet = /^- /.test(line)
    const isNumber = /^\d+\. /.test(line)
    if (isCheck || isBullet || isNumber) {
      const listType = isCheck ? 'check' : isNumber ? 'number' : 'bullet'
      const items: Json[] = []
      let n = 1
      while (i < lines.length) {
        const l = lines[i]
        const m = isCheck
          ? l.match(/^- \[( |x)\] (.*)$/)
          : isNumber
            ? l.match(/^\d+\. (.*)$/)
            : l.match(/^- (.*)$/)
        if (!m) break
        const text = isCheck ? m[2] : m[1]
        items.push(
          block('listitem', inline(text), {
            value: n++,
            ...(isCheck ? { checked: m[1] === 'x' } : {}),
          }),
        )
        i++
      }
      children.push(
        block('list', items, { listType, start: 1, tag: listType === 'number' ? 'ol' : 'ul' }),
      )
      continue
    }

    // Paragraph: gather consecutive non-empty lines that start nothing else.
    const para: string[] = []
    while (i < lines.length && lines[i].trim() && !/^(#{2,4}\s|:::|\||- |\d+\. )/.test(lines[i]))
      para.push(lines[i++].trim())
    children.push(paragraph(para.join(' ')))
  }

  return { root: { type: 'root', version: 1, direction: 'ltr', format: '', indent: 0, children } }
}
