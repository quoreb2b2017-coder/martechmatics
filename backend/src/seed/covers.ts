import sharp from 'sharp'

import type { LayerKey } from '@/lib/constants'

/**
 * Generates original abstract cover art for starter content: stacked bands
 * in the pillar's layer color, arranged from a hash of the slug so each
 * cover differs. Owned by MartechMatics, so no licensing questions.
 */

const PALETTES: Record<LayerKey, { bg: string; bands: string[] }> = {
  strategy: { bg: '#14172a', bands: ['#2b3bd6', '#8c98ff', '#e7eaf3', '#4cc3c8'] },
  orchestration: { bg: '#1b2690', bands: ['#8c98ff', '#e6e9fc', '#2b3bd6', '#4cc3c8'] },
  data: { bg: '#0b3f42', bands: ['#4cc3c8', '#0b6e73', '#e7f6f6', '#8c98ff'] },
  activation: { bg: '#5a0b28', bands: ['#f07aa3', '#b5174f', '#fde8ef', '#e0a84a'] },
  intelligence: { bg: '#3d2700', bands: ['#e0a84a', '#875400', '#fbf1df', '#f07aa3'] },
  newsroom: { bg: '#14172a', bands: ['#e7eaf3', '#8c98ff', '#4cc3c8', '#f07aa3'] },
}

function hash(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function rng(seed: number) {
  let s = seed || 1
  return () => {
    s ^= s << 13
    s ^= s >>> 17
    s ^= s << 5
    return ((s >>> 0) % 10000) / 10000
  }
}

export function coverSvg(slug: string, layer: LayerKey, width = 1600, height = 900): string {
  const palette = PALETTES[layer] ?? PALETTES.strategy
  const rand = rng(hash(slug))
  const bands: string[] = []
  const count = 5 + Math.floor(rand() * 3)
  const gap = 18
  const bandH = (height * 0.62 - gap * (count - 1)) / count
  const top = height * 0.19
  for (let i = 0; i < count; i++) {
    const w = width * (0.34 + rand() * 0.5)
    const x = width * 0.08 + rand() * (width * 0.92 - w - width * 0.08)
    const y = top + i * (bandH + gap)
    const color = palette.bands[Math.floor(rand() * palette.bands.length)]
    const opacity = (0.55 + rand() * 0.45).toFixed(2)
    bands.push(
      `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w.toFixed(1)}" height="${bandH.toFixed(1)}" rx="${(bandH / 3).toFixed(1)}" fill="${color}" opacity="${opacity}"/>`,
    )
    if (rand() > 0.55) {
      const dx = x + w + 14
      if (dx + bandH < width * 0.95)
        bands.push(
          `<circle cx="${(dx + bandH / 2).toFixed(1)}" cy="${(y + bandH / 2).toFixed(1)}" r="${(bandH / 2.6).toFixed(1)}" fill="${color}" opacity="${opacity}"/>`,
        )
    }
  }
  const grid: string[] = []
  for (let x = 80; x < width; x += 80)
    grid.push(`<line x1="${x}" y1="0" x2="${x}" y2="${height}"/>`)
  for (let y = 80; y < height; y += 80)
    grid.push(`<line x1="0" y1="${y}" x2="${width}" y2="${y}"/>`)
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
<rect width="100%" height="100%" fill="${palette.bg}"/>
<g stroke="#ffffff" stroke-opacity="0.06" stroke-width="1">${grid.join('')}</g>
${bands.join('\n')}
</svg>`
}

export async function coverPng(slug: string, layer: LayerKey): Promise<Buffer> {
  return sharp(Buffer.from(coverSvg(slug, layer)))
    .png({ compressionLevel: 9 })
    .toBuffer()
}
