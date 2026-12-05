import sharp from 'sharp'

import type { LayerKey } from '@/lib/constants'

/**
 * Original cover art. The picture is chosen from the article topic, and the
 * slug changes the layout so two pieces about the same idea still differ.
 */

const PALETTES: Record<LayerKey, { bg: string; ink: string; primary: string; accent: string; soft: string }> = {
  strategy: { bg: '#14172a', ink: '#e7eaf3', primary: '#2b3bd6', accent: '#4cc3c8', soft: '#8c98ff' },
  orchestration: { bg: '#1b2690', ink: '#e6e9fc', primary: '#8c98ff', accent: '#4cc3c8', soft: '#c5ccff' },
  data: { bg: '#0b3f42', ink: '#e7f6f6', primary: '#4cc3c8', accent: '#8c98ff', soft: '#9ee7ea' },
  activation: { bg: '#5a0b28', ink: '#fde8ef', primary: '#f07aa3', accent: '#e0a84a', soft: '#f7b3c8' },
  intelligence: { bg: '#3d2700', ink: '#fbf1df', primary: '#e0a84a', accent: '#f07aa3', soft: '#f0cf90' },
  newsroom: { bg: '#14172a', ink: '#e7eaf3', primary: '#8c98ff', accent: '#f07aa3', soft: '#4cc3c8' },
}

type Palette = (typeof PALETTES)[LayerKey]
type Rng = () => number

const MOTIFS = [
  'accounts',
  'signals',
  'paths',
  'sequence',
  'filter',
  'gates',
  'merge',
  'sprawl',
  'governance',
  'compare',
  'dashboard',
  'grid',
  'inbox',
  'loop',
  'route',
  'network',
] as const

type Motif = (typeof MOTIFS)[number]

const RULES: [RegExp, Motif][] = [
  [/dmarc|unsubscribe|bulk sender|\binbox\b|\bemail\b/, 'inbox'],
  [/closing the loop|pipeline outcome|\bads\b|linkedin/, 'loop'],
  [/lead routing|\brouting\b/, 'route'],
  [/buying committee|\baccounts?\b|\babm\b|account-based|account list/, 'accounts'],
  [/intent|\bsignal/, 'signals'],
  [/attribution/, 'paths'],
  [/nurture|behaviou?r/, 'sequence'],
  [/syndication|lead quality/, 'filter'],
  [/\bmql\b|\bsql\b|qualification/, 'gates'],
  [/customer data|\bcdp\b|unified profile/, 'merge'],
  [/sprawl|\bstack\b/, 'sprawl'],
  [/governance|compliance|\bpolicy\b/, 'governance'],
  [/evaluat|buyer.?s guide|\bscore\b|checklist/, 'compare'],
  [/automation|\bworkflow\b/, 'sequence'],
  [/analytics|dashboard|measurement|metric/, 'dashboard'],
  [/\bcrm\b|data quality/, 'grid'],
]

const CAPTIONS: Record<Motif, string> = {
  accounts: 'connected account circles, with one buying group highlighted and measured',
  signals: 'three intent signals of different strength reaching one buyer',
  paths: 'attribution paths of different weight arriving at one outcome',
  sequence: 'a message sequence that branches when behavior changes',
  filter: 'content assets passing through a lead-quality filter',
  gates: 'leads narrowing through two qualification gates',
  merge: 'separate data streams merging into one customer profile',
  sprawl: 'scattered marketing tools being drawn into one ordered stack',
  governance: 'a shield and checklist for a governance framework',
  compare: 'platform options compared as scored columns',
  dashboard: 'a measurement chart with one result called out',
  grid: 'a data-quality grid with rows marked pass or fail',
  inbox: 'email messages, one of them checked for delivery rules',
  loop: 'a closed loop from pipeline results back to advertising',
  route: 'leads splitting from one source toward different destinations',
  network: 'a diagram of the ideas connected in this topic',
}

function hash(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed: number): Rng {
  let s = seed || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 10000) / 10000
  }
}

export function coverMotif(topic: string): Motif {
  const text = topic.toLowerCase().replace(/[-_]/g, ' ')
  return RULES.find(([rule]) => rule.test(text))?.[1] ?? 'network'
}

/** Alt text that names the picture and the topic it was made for. */
export function coverCaption(topic: string): string {
  const motif = coverMotif(topic)
  const name = topic
    .replace(/-(?=\s|,|$)/g, '')
    .replace(/[_-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return `Illustration of ${CAPTIONS[motif]}, for ${name}`
}

const n = (v: number) => v.toFixed(1)

function backdrop(width: number, height: number): string {
  const lines: string[] = []
  for (let x = 80; x < width; x += 80) lines.push(`<line x1="${x}" y1="0" x2="${x}" y2="${height}"/>`)
  for (let y = 80; y < height; y += 80) lines.push(`<line x1="0" y1="${y}" x2="${width}" y2="${y}"/>`)
  return `<g stroke="#ffffff" stroke-opacity="0.05" stroke-width="1">${lines.join('')}</g>`
}

function circle(cx: number, cy: number, r: number, fill: string, opacity = 1): string {
  return `<circle cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}" fill="${fill}" opacity="${opacity}"/>`
}

function round(x: number, y: number, w: number, h: number, fill: string, radius = 16, opacity = 1): string {
  return `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${radius}" fill="${fill}" opacity="${opacity}"/>`
}

function line(x1: number, y1: number, x2: number, y2: number, stroke: string, width = 6, dash = ''): string {
  const extra = dash ? ` stroke-dasharray="${dash}"` : ''
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round"${extra}/>`
}

function accounts(p: Palette, rand: Rng): string {
  const count = 8 + Math.floor(rand() * 2)
  const highlight = Math.floor(rand() * count)
  const parts: string[] = []
  const nodes = Array.from({ length: count }, (_, i) => {
    const ring = i < 4 ? 0 : 1
    const slot = ring === 0 ? i : i - 4
    const total = ring === 0 ? 4 : count - 4
    const angle = -Math.PI / 2 + (slot / total) * Math.PI * 2 + rand() * 0.25
    const radius = ring === 0 ? 150 : 280
    return { x: 700 + Math.cos(angle) * radius, y: 450 + Math.sin(angle) * radius * 0.82 }
  })
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]
    const b = nodes[(i + 1 + Math.floor(rand() * 2)) % nodes.length]
    parts.push(line(a.x, a.y, b.x, b.y, p.soft, 5))
  }
  nodes.forEach((node, i) => {
    const hot = i === highlight
    parts.push(circle(node.x, node.y, hot ? 46 : 28, hot ? p.accent : p.primary))
    if (hot) parts.push(circle(node.x, node.y, 68, 'none'))
    if (hot)
      parts.push(
        `<circle cx="${n(node.x)}" cy="${n(node.y)}" r="68" fill="none" stroke="${p.ink}" stroke-width="4"/>`,
      )
  })
  const meterX = 1120
  for (let i = 0; i < 4; i++) {
    const h = 80 + ((i * 2 + highlight) % 4) * 55
    parts.push(round(meterX + i * 52, 640 - h, 36, h, i === highlight % 4 ? p.accent : p.primary, 10))
  }
  return parts.join('')
}

function signals(p: Palette, rand: Rng): string {
  const parts: string[] = []
  const strengths = [0.45, 0.75, 1].map((v, i) => v * (0.75 + rand() * 0.35) + i * 0.05)
  strengths.forEach((strength, i) => {
    const x = 180 + i * 210
    const dots = 2 + Math.round(strength * 3)
    for (let d = 0; d < dots; d++) parts.push(circle(x, 250 + d * 70, 16, i === 2 ? p.accent : p.primary))
    const y = 250 + ((dots - 1) * 70) / 2
    parts.push(
      `<path d="M ${n(x + 30)} ${n(y)} C ${n(700)} ${n(y + (i - 1) * 80)}, ${n(980)} ${n(430 + (i - 1) * 40)}, 1180 450" fill="none" stroke="${i === 1 ? p.accent : p.soft}" stroke-width="${n(4 + strength * 8)}" stroke-linecap="round"/>`,
    )
  })
  parts.push(circle(1240, 450, 92, p.primary), circle(1240, 450, 48, p.ink, 0.9))
  return parts.join('')
}

function paths(p: Palette, rand: Rng): string {
  const parts: string[] = []
  const count = 4
  const hidden = Math.floor(rand() * count)
  for (let i = 0; i < count; i++) {
    const y = 180 + i * 160
    const weight = 4 + ((i * 3 + Math.floor(rand() * 3)) % 5) * 4
    const endX = i === hidden ? 980 : 1280
    parts.push(circle(220, y, 22, p.primary))
    parts.push(
      `<path d="M 250 ${n(y)} C 620 ${n(y + (rand() - 0.5) * 80)}, 900 ${n(420 + (i - 1.5) * 30)}, ${endX} 450" fill="none" stroke="${i === hidden ? p.soft : p.ink}" stroke-width="${weight}" stroke-linecap="round" opacity="${i === hidden ? 0.45 : 0.9}"${i === hidden ? ' stroke-dasharray="16 14"' : ''}/>`,
    )
  }
  parts.push(circle(1340, 450, 70, p.accent))
  return parts.join('')
}

function sequence(p: Palette, rand: Rng): string {
  const parts: string[] = []
  const branch = 1 + Math.floor(rand() * 2)
  const xs = [140, 440, 740, 1040]
  xs.forEach((x, i) => {
    parts.push(round(x, 280, 200, 130, i === branch ? p.accent : p.primary, 22))
    parts.push(round(x + 28, 318, 90 + rand() * 40, 14, p.ink, 7, 0.85))
    parts.push(round(x + 28, 350, 50 + rand() * 30, 14, p.ink, 7, 0.45))
    if (i < xs.length - 1) parts.push(line(x + 210, 345, xs[i + 1] - 16, 345, p.ink, 6))
  })
  const bx = xs[branch]
  parts.push(line(bx + 100, 410, bx + 100, 560, p.ink, 6))
  parts.push(round(bx, 560, 200, 110, p.soft, 22))
  parts.push(round(bx + 28, 598, 80, 14, p.bg, 7))
  return parts.join('')
}

function filter(p: Palette, rand: Rng): string {
  const parts: string[] = []
  const dropped = Math.floor(rand() * 3)
  for (let i = 0; i < 4; i++) {
    parts.push(round(160, 200 + i * 130, 150, 100, i === dropped ? p.soft : p.primary, 16))
    parts.push(round(184, 228 + i * 130, 80, 12, p.ink, 6, 0.8))
  }
  parts.push(
    `<path d="M 520 160 H 760 L 680 740 H 600 Z" fill="${p.accent}" opacity="0.95"/>`,
    `<path d="M 560 250 H 720 M 575 360 H 705 M 590 470 H 690" stroke="${p.bg}" stroke-width="10" stroke-linecap="round"/>`,
  )
  for (let i = 0; i < 2; i++) parts.push(round(980, 300 + i * 180, 170, 120, p.ink, 16, 0.92))
  parts.push(round(1040, 760, 150, 28, p.soft, 14, 0.7))
  return parts.join('')
}

function gates(p: Palette, rand: Rng): string {
  const parts: string[] = [line(560, 140, 560, 760, p.ink, 8), line(1040, 140, 1040, 760, p.accent, 8)]
  const gap = 40 + Math.floor(rand() * 30)
  parts.push(round(548, 390, 24, gap, p.bg, 4), round(1028, 400, 24, gap + 10, p.bg, 4))
  const columns = [8, 4, 2]
  columns.forEach((count, col) => {
    for (let i = 0; i < count; i++) {
      const x = 180 + col * 480 + (i % 2) * 70
      const y = 200 + Math.floor(i / 1) * (col === 0 ? 70 : 110) + (i % 2) * 16
      parts.push(circle(x, Math.min(y, 720), 22, col === 2 ? p.accent : p.primary))
    }
  })
  return parts.join('')
}

function merge(p: Palette, rand: Rng): string {
  const colors = [p.primary, p.accent, p.soft]
  const shift = (rand() - 0.5) * 40
  const parts = colors.map((color, i) => {
    const y = 200 + i * 220
    return `<path d="M 140 ${n(y)} C 480 ${n(y + shift)}, 860 ${n(450 + (i - 1) * 40)}, 1080 450" fill="none" stroke="${color}" stroke-width="${18 + i * 4}" stroke-linecap="round"/>`
  })
  parts.push(circle(1240, 450, 130, p.ink, 0.95), circle(1240, 450, 78, p.primary), circle(1240, 450, 32, p.accent))
  return parts.join('')
}

function sprawl(p: Palette, rand: Rng): string {
  const parts: string[] = []
  for (let i = 0; i < 11; i++) {
    const x = 120 + rand() * 560
    const y = 140 + rand() * 600
    const w = 70 + rand() * 90
    const tilt = Math.round((rand() - 0.5) * 28)
    parts.push(
      `<g transform="rotate(${tilt} ${n(x)} ${n(y)})">${round(x, y, w, 36, i % 3 === 0 ? p.accent : p.primary, 10)}</g>`,
    )
  }
  parts.push(line(860, 450, 980, 450, p.ink, 8))
  parts.push(`<path d="M 960 428 L 1000 450 L 960 472" fill="none" stroke="${p.ink}" stroke-width="8" stroke-linejoin="round"/>`)
  for (let i = 0; i < 5; i++) parts.push(round(1080, 170 + i * 120, 340, 64, i === 2 ? p.accent : p.ink, 16, i === 2 ? 1 : 0.88))
  return parts.join('')
}

function governance(p: Palette, rand: Rng): string {
  const checked = new Set([0, 1, 3].map((i) => (i + Math.floor(rand() * 2)) % 4))
  const rows = [0, 1, 2, 3].map((i) => {
    const y = 300 + i * 90
    const mark = checked.has(i) ? circle(690, y, 16, p.accent) : circle(690, y, 16, 'none')
    return `${mark}<circle cx="690" cy="${y}" r="16" fill="${checked.has(i) ? p.accent : 'none'}" stroke="${p.ink}" stroke-width="4"/>${round(740, y - 10, 220, 20, p.ink, 8, 0.85)}`
  })
  return `<path d="M800 130 L1120 250 L1120 500 Q1120 700 800 800 Q480 700 480 500 L480 250 Z" fill="${p.primary}"/>${rows.join('')}`
}

function compare(p: Palette, rand: Rng): string {
  const best = Math.floor(rand() * 3)
  return [0, 1, 2]
    .map((i) => {
      const x = 260 + i * 400
      const score = 2 + ((i + best) % 3) + (i === best ? 2 : 0)
      const bars = Array.from({ length: 4 }, (_, b) =>
        round(x + 36, 250 + b * 70, b < score ? 180 : 90, 28, b < score ? (i === best ? p.accent : p.ink) : p.soft, 8),
      )
      return `${round(x, 180, 280, 520, p.primary, 28, 0.95)}${bars.join('')}${i === best ? circle(x + 230, 250, 22, p.bg) : ''}`
    })
    .join('')
}

function dashboard(p: Palette, rand: Rng): string {
  const hot = Math.floor(rand() * 6)
  const bars = Array.from({ length: 6 }, (_, i) => {
    const h = 120 + ((hash(String(i)) + Math.floor(rand() * 4)) % 5) * 70
    return round(240 + i * 180, 700 - h, 90, h, i === hot ? p.accent : p.primary, 12)
  })
  return `${line(180, 720, 1420, 720, p.ink, 4)}${bars.join('')}${circle(240 + hot * 180 + 45, 180, 28, p.accent)}`
}

function qualityGrid(p: Palette, rand: Rng): string {
  const fail = new Set([2, 7, 9].map((i) => (i + Math.floor(rand() * 3)) % 16))
  const cells: string[] = []
  for (let i = 0; i < 16; i++) {
    const x = 280 + (i % 4) * 270
    const y = 160 + Math.floor(i / 4) * 170
    const bad = fail.has(i)
    cells.push(round(x, y, 210, 120, bad ? p.primary : p.ink, 18, bad ? 0.55 : 0.92))
    cells.push(bad ? line(x + 40, y + 40, x + 90, y + 90, p.accent, 8) : circle(x + 48, y + 60, 16, p.accent))
    if (!bad) cells.push(round(x + 84, y + 50, 80, 16, p.primary, 8))
  }
  return cells.join('')
}

function inbox(p: Palette, rand: Rng): string {
  const flagged = Math.floor(rand() * 3)
  return [0, 1, 2]
    .map((i) => {
      const y = 170 + i * 210
      const flap = `<path d="M 460 ${n(y + 8)} L 800 ${n(y + 78)} L 1140 ${n(y + 8)}" fill="none" stroke="${p.ink}" stroke-width="8" stroke-linejoin="round"/>`
      const mark =
        i === flagged
          ? `<path d="M 960 ${n(y + 70)} l 22 24 l 46 -52" fill="none" stroke="${p.ink}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`
          : round(560, y + 86, 160, 14, p.ink, 7, 0.55)
      return `${round(460, y, 680, 150, i === flagged ? p.accent : p.primary, 24)}${flap}${mark}`
    })
    .join('')
}

function loop(p: Palette, rand: Rng): string {
  const nodes = [
    { x: 800, y: 210 },
    { x: 1140, y: 640 },
    { x: 460, y: 640 },
  ]
  const hot = Math.floor(rand() * nodes.length)
  const links = nodes.map((node, i) => line(node.x, node.y, nodes[(i + 1) % nodes.length].x, nodes[(i + 1) % nodes.length].y, p.ink, 8))
  const dots = nodes.map((node, i) => circle(node.x, node.y, i === hot ? 62 : 44, i === hot ? p.accent : p.primary))
  return links.join('') + dots.join('')
}

function route(p: Palette, rand: Rng): string {
  const dests = [0, 1, 2, 3].map((i) => ({ x: 1200, y: 150 + i * 190 }))
  const hot = Math.floor(rand() * dests.length)
  const paths = dests.map(
    (d, i) =>
      `<path d="M 360 450 C 700 ${n(d.y)} 920 ${n(d.y)} 1120 ${n(d.y)}" fill="none" stroke="${i === hot ? p.accent : p.soft}" stroke-width="${i === hot ? 10 : 5}" stroke-linecap="round"/>`,
  )
  const ends = dests.map((d, i) => circle(d.x, d.y, i === hot ? 34 : 22, i === hot ? p.accent : p.ink))
  return `${circle(260, 450, 52, p.primary)}${paths.join('')}${ends.join('')}`
}

function network(p: Palette, rand: Rng): string {
  const count = 6 + Math.floor(rand() * 3)
  const focus = Math.floor(rand() * count)
  const nodes = Array.from({ length: count }, (_, i) => {
    const angle = -Math.PI / 2 + (i / count) * Math.PI * 2
    const radius = 250 + rand() * 70
    return { x: 800 + Math.cos(angle) * radius, y: 450 + Math.sin(angle) * radius * 0.78 }
  })
  const parts: string[] = []
  for (let i = 0; i < count; i++) {
    const a = nodes[i]
    const b = nodes[(i + 1) % count]
    parts.push(line(a.x, a.y, b.x, b.y, p.soft, 5))
    if (rand() > 0.5) parts.push(line(a.x, a.y, nodes[focus].x, nodes[focus].y, p.accent, 4))
  }
  nodes.forEach((node, i) => parts.push(circle(node.x, node.y, i === focus ? 48 : 26, i === focus ? p.accent : p.primary)))
  return parts.join('')
}

const DRAW: Record<Motif, (p: Palette, rand: Rng) => string> = {
  accounts,
  signals,
  paths,
  sequence,
  filter,
  gates,
  merge,
  sprawl,
  governance,
  compare,
  dashboard,
  grid: qualityGrid,
  inbox,
  loop,
  route,
  network,
}

export function coverSvg(slug: string, layer: LayerKey, topic = '', width = 1600, height = 900): string {
  const palette = PALETTES[layer] ?? PALETTES.strategy
  const subject = `${topic} ${slug}`.trim()
  const motif = coverMotif(subject)
  const scene = DRAW[motif](palette, rng(hash(`${slug}:${motif}`)))
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="100%" height="100%" fill="${palette.bg}"/>
${backdrop(width, height)}
${scene}
</svg>`
}

export async function coverPng(slug: string, layer: LayerKey, topic = ''): Promise<Buffer> {
  return sharp(Buffer.from(coverSvg(slug, layer, topic)))
    .png({ compressionLevel: 9 })
    .toBuffer()
}
