import Link from 'next/link'

import type { Category } from '@/payload-types'
import { LAYERS, type LayerKey } from '@/lib/constants'
import { getCategories, getCategoryCounts } from '@/lib/queries'

const ORDER: LayerKey[] = ['intelligence', 'activation', 'orchestration', 'data']

/**
 * The topic explorer, drawn as a marketing stack. Pillars sit in the layer
 * they belong to; stack strategy runs down the side because it spans every
 * layer. Pillars without published coverage are left out.
 */
export async function StackMap() {
  const [categories, counts] = await Promise.all([getCategories(), getCategoryCounts()])
  const has = (c: Category) => (counts.get(c.id) ?? 0) > 0
  const pillars = categories.filter((c) => !c.parent && has(c))
  const childrenOf = (id: number) =>
    categories.filter(
      (c) => (typeof c.parent === 'object' ? c.parent?.id : c.parent) === id && has(c),
    )
  const strategy = pillars.find((p) => p.layer === 'strategy')
  const layers = ORDER.map((key) => ({
    key,
    pillars: pillars.filter((p) => p.layer === key),
  })).filter((l) => l.pillars.length)

  if (!layers.length && !strategy) return null

  return (
    <div className="stack-map">
      {strategy ? (
        <Link
          className="stack-map__spine"
          href={strategy.path || `/topics/${strategy.slug}`}
          style={{ ['--spine-rows' as string]: Math.max(layers.length, 1) }}
        >
          <strong>{strategy.name}</strong>
          <span>{LAYERS.strategy.summary}</span>
        </Link>
      ) : null}
      {layers.map((layer) => (
        <div key={layer.key} className="stack-layer" data-layer={layer.key}>
          <p className="stack-layer__name">
            {LAYERS[layer.key].label}
            <small>{LAYERS[layer.key].summary}</small>
          </p>
          <div className="stack-layer__tiles">
            {layer.pillars.map((pillar) => {
              const subs = childrenOf(pillar.id)
              return (
                <Link
                  key={pillar.id}
                  className="stack-tile"
                  href={pillar.path || `/topics/${pillar.slug}`}
                >
                  <strong>{pillar.name}</strong>
                  <span>
                    {subs.length
                      ? subs.map((s) => s.shortName || s.name).join(', ')
                      : pillar.description}
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
