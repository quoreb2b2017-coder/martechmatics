import Link from 'next/link'

import type { Product, Vendor } from '@/payload-types'
import { formatDay } from '@/lib/dates'
import { populated } from '@/lib/docs'

export const SUPPORT_LABELS: Record<string, string> = {
  included: 'Included',
  partial: 'Partial',
  addon: 'Paid add-on',
  integration: 'Via integration',
  no: 'Not offered',
  unknown: 'Not verified',
}

export const PRICING_LABELS: Record<string, string> = {
  free: 'Free',
  freemium: 'Free plan plus paid tiers',
  'per-seat': 'Per seat',
  'by-records': 'By contacts or records',
  usage: 'Usage based',
  tiered: 'Tiered packages',
  quote: 'Quote only',
}

/** Disclosure for one or more vendors with commercial relationships. */
export function VendorDisclosure({ vendors }: { vendors: Vendor[] }) {
  const flagged = vendors.filter((v) => v.commercial?.affiliate || v.commercial?.advertiser)
  if (!flagged.length) return null
  return (
    <div className="notice" data-kind="affiliate" role="note">
      <strong>Commercial relationships</strong>
      {flagged.map((v) => (
        <p key={v.id}>
          {v.name}:{' '}
          {[
            v.commercial?.affiliate
              ? 'we may earn a commission from purchases made through our links'
              : null,
            v.commercial?.advertiser ? 'a current or recent advertiser' : null,
          ]
            .filter(Boolean)
            .join(', and ')}
          . {v.commercial?.notes}
        </p>
      ))}
      <p>
        These relationships do not affect our assessments.{' '}
        <Link href="/affiliate-disclosure">How we handle them</Link>
      </p>
    </div>
  )
}

export function ProductTable({ products }: { products: Product[] }) {
  if (!products.length) return null
  return (
    <div className="table-scroll">
      <table className="compare-table">
        <caption className="visually-hidden">Products in this category</caption>
        <thead>
          <tr>
            <th scope="col">Product</th>
            <th scope="col">Vendor</th>
            <th scope="col">Pricing model</th>
            <th scope="col">Last reviewed</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => {
            const vendor = populated(p.vendor as Vendor | string)
            return (
              <tr key={p.id}>
                <th scope="row">
                  <Link href={p.path || `/software/products/${p.slug}`}>{p.name}</Link>
                </th>
                <td>
                  {vendor ? (
                    <Link href={vendor.path || `/software/vendors/${vendor.slug}`}>
                      {vendor.name}
                    </Link>
                  ) : null}
                </td>
                <td>{p.pricingModel ? PRICING_LABELS[p.pricingModel] : 'Not published'}</td>
                <td>{p.lastReviewedAt ? formatDay(p.lastReviewedAt, true) : ''}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function Reviewed({
  date,
  by,
}: {
  date?: string | null
  by?: { name: string; path?: string | null; slug: string } | null
}) {
  if (!date) return null
  return (
    <span>
      Last reviewed {formatDay(date)}
      {by ? (
        <>
          {' '}
          by <Link href={by.path || `/authors/${by.slug}`}>{by.name}</Link>
        </>
      ) : null}
    </span>
  )
}
