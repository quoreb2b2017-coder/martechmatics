import type { CollectionBeforeChangeHook, CollectionConfig, Field } from 'payload'
import { APIError } from 'payload'

import {
  anyone,
  canEditOwnDrafts,
  fieldStaff,
  hasRole,
  isAdmin,
  isEditorOrAdmin,
  isStaff,
  publishedOrStaff,
} from '@/access'
import { editorialEditor } from '@/editor'
import { createdByField, setCreatedBy } from '@/fields/createdBy'
import { lastReviewedField, pathField, seoGroup, slugField, sourceUrlField } from '@/fields/common'
import { revalidateDocAndListings } from '@/hooks/revalidate'
import { paths } from '@/lib/urls'

/**
 * Software intelligence. Design rules:
 * - Every factual claim about a vendor or product carries a source link and a
 *   "verified on" date, so stale facts are visible and fixable.
 * - Commercial relationships are recorded per vendor and disclosed wherever
 *   that vendor appears. Payment never changes placement or assessment.
 * - There are no star ratings. Assessments are written, criterion by
 *   criterion, against a published methodology.
 */

const setPath =
  (builder: (slug: string) => string): CollectionBeforeChangeHook =>
  ({ data }) => {
    if (data.slug) data.path = builder(data.slug)
    return data
  }

const requireEditorToPublish: CollectionBeforeChangeHook = ({ data, req }) => {
  if (req.context?.seed) return data
  if (data._status === 'published' && !hasRole(req.user, 'admin', 'editor')) {
    throw new APIError('Only editors can publish software coverage.', 403)
  }
  if (data._status === 'published' && !data.lastReviewedAt) {
    throw new APIError(
      'Set "Last reviewed" before publishing so readers know how current this is.',
      400,
    )
  }
  return data
}

const verifiedFact = (name: string, label: string, description?: string): Field => ({
  name,
  label,
  type: 'array',
  admin: { description },
  fields: [
    {
      type: 'row',
      fields: [
        { name: 'label', type: 'text', required: true },
        { name: 'value', type: 'text', required: true },
      ],
    },
    {
      type: 'row',
      fields: [
        { ...(sourceUrlField('sourceUrl', 'Source') as object), required: true } as Field,
        {
          name: 'verifiedOn',
          type: 'date',
          required: true,
          admin: { date: { pickerAppearance: 'dayOnly' } },
        },
      ],
    },
  ],
})

/* ------------------------------------------------------------------ */

export const SoftwareCategories: CollectionConfig = {
  slug: 'software-categories',
  labels: { singular: 'Software category', plural: 'Software categories' },
  admin: {
    useAsTitle: 'name',
    group: 'Software intelligence',
    defaultColumns: ['name', 'slug', 'order'],
  },
  defaultSort: 'order',
  access: { read: anyone, create: isEditorOrAdmin, update: isEditorOrAdmin, delete: isAdmin },
  hooks: {
    beforeChange: [setPath(paths.softwareCategory)],
    afterChange: [revalidateDocAndListings(['/software', '/software/[category]'])],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    pathField,
    { name: 'order', type: 'number', defaultValue: 100, admin: { position: 'sidebar' } },
    { name: 'description', type: 'textarea', required: true, maxLength: 280 },
    {
      name: 'image',
      label: 'Header photo',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'evaluationCriteria',
      type: 'array',
      admin: {
        description:
          'What buyers should weigh in this category. Reused by comparisons and buying guides.',
      },
      fields: [
        { name: 'criterion', type: 'text', required: true },
        { name: 'whyItMatters', type: 'textarea', required: true },
      ],
    },
    {
      name: 'editorialCategory',
      label: 'Related topic hub',
      type: 'relationship',
      relationTo: 'categories',
      filterOptions: { parent: { exists: false } },
    },
    seoGroup,
  ],
}

export const Vendors: CollectionConfig = {
  slug: 'vendors',
  labels: { singular: 'Vendor profile', plural: 'Vendor profiles' },
  admin: {
    useAsTitle: 'name',
    group: 'Software intelligence',
    defaultColumns: ['name', 'lastReviewedAt', '_status'],
    preview: (doc) => (doc?.path ? `/preview?path=${encodeURIComponent(String(doc.path))}` : null),
  },
  access: {
    read: publishedOrStaff,
    create: isStaff,
    update: canEditOwnDrafts,
    delete: isAdmin,
    readVersions: isStaff,
  },
  versions: { drafts: { autosave: { interval: 2000 } }, maxPerDoc: 30 },
  hooks: {
    beforeChange: [setCreatedBy, setPath(paths.vendor), requireEditorToPublish],
    afterChange: [revalidateDocAndListings(['/software'])],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Profile',
          fields: [
            sourceUrlField('website', 'Official website'),
            {
              name: 'logo',
              type: 'upload',
              relationTo: 'media',
              admin: {
                description: 'Use the vendor’s press kit logo and record the license as "press".',
              },
            },
            {
              name: 'summary',
              type: 'textarea',
              required: true,
              maxLength: 400,
              admin: {
                description:
                  'Our own description of what the company sells and who it serves. Do not paste vendor marketing copy.',
              },
            },
            { name: 'overview', type: 'richText', editor: editorialEditor },
            verifiedFact(
              'facts',
              'Company facts',
              'Headquarters, founding year, ownership and similar. Each one needs a source and the date you checked it.',
            ),
          ],
        },
        {
          label: 'Commercial relationship',
          fields: [
            {
              name: 'commercial',
              type: 'group',
              admin: {
                description:
                  'Disclosed on every page where this vendor appears. Kept up to date by the commercial team and checked by editors.',
              },
              fields: [
                {
                  name: 'affiliate',
                  label: 'We have an affiliate relationship',
                  type: 'checkbox',
                  defaultValue: false,
                },
                {
                  name: 'advertiser',
                  label: 'Current or recent advertiser or sponsor',
                  type: 'checkbox',
                  defaultValue: false,
                },
                { name: 'notes', label: 'Public disclosure wording', type: 'textarea' },
                { name: 'internalNotes', type: 'textarea', access: { read: fieldStaff } },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [seoGroup] },
      ],
    },
    slugField('name'),
    pathField,
    lastReviewedField,
    {
      name: 'reviewedBy',
      type: 'relationship',
      relationTo: 'authors',
      admin: { position: 'sidebar' },
    },
    createdByField,
  ],
}

const featureSupport: Field = {
  name: 'support',
  type: 'select',
  required: true,
  defaultValue: 'unknown',
  options: [
    { label: 'Included', value: 'included' },
    { label: 'Partial or limited', value: 'partial' },
    { label: 'Paid add-on', value: 'addon' },
    { label: 'Through an integration', value: 'integration' },
    { label: 'Not offered', value: 'no' },
    { label: 'Not verified', value: 'unknown' },
  ],
}

export const Products: CollectionConfig = {
  slug: 'products',
  labels: { singular: 'Product profile', plural: 'Product profiles' },
  admin: {
    useAsTitle: 'name',
    group: 'Software intelligence',
    defaultColumns: ['name', 'vendor', 'categories', 'lastReviewedAt', '_status'],
    preview: (doc) => (doc?.path ? `/preview?path=${encodeURIComponent(String(doc.path))}` : null),
  },
  access: {
    read: publishedOrStaff,
    create: isStaff,
    update: canEditOwnDrafts,
    delete: isAdmin,
    readVersions: isStaff,
  },
  versions: { drafts: { autosave: { interval: 2000 } }, maxPerDoc: 30 },
  hooks: {
    beforeChange: [setCreatedBy, setPath(paths.product), requireEditorToPublish],
    afterChange: [revalidateDocAndListings(['/software', '/software/[category]'])],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Overview',
          fields: [
            { name: 'vendor', type: 'relationship', relationTo: 'vendors', required: true },
            {
              name: 'categories',
              type: 'relationship',
              relationTo: 'software-categories',
              hasMany: true,
              required: true,
            },
            {
              name: 'summary',
              type: 'textarea',
              required: true,
              maxLength: 400,
              admin: { description: 'Our own words.' },
            },
            {
              name: 'suitedTo',
              label: 'Who it suits',
              type: 'textarea',
              admin: {
                description:
                  'Based on documented capabilities and our evaluation, not vendor claims.',
              },
            },
            { name: 'considerations', label: 'Things to check before buying', type: 'textarea' },
            { name: 'assessment', type: 'richText', editor: editorialEditor },
            sourceUrlField('productUrl', 'Product page'),
            {
              ...(sourceUrlField('affiliateUrl', 'Affiliate link') as object),
              admin: {
                description:
                  'If set, buttons use this link with rel="sponsored" and the page shows the affiliate disclosure.',
              },
            } as Field,
          ],
        },
        {
          label: 'Pricing',
          fields: [
            {
              name: 'pricingModel',
              type: 'select',
              options: [
                { label: 'Free', value: 'free' },
                { label: 'Free plan plus paid tiers', value: 'freemium' },
                { label: 'Per seat', value: 'per-seat' },
                { label: 'By contacts or records', value: 'by-records' },
                { label: 'Usage based', value: 'usage' },
                { label: 'Tiered packages', value: 'tiered' },
                { label: 'Quote only', value: 'quote' },
              ],
            },
            {
              name: 'pricingNotes',
              type: 'textarea',
              admin: {
                description:
                  'What the vendor publishes about price. Never estimate unpublished prices.',
              },
            },
            sourceUrlField('pricingSourceUrl', 'Pricing source'),
            {
              name: 'pricingVerifiedOn',
              type: 'date',
              admin: { date: { pickerAppearance: 'dayOnly' } },
            },
          ],
        },
        {
          label: 'Features and integrations',
          fields: [
            {
              name: 'features',
              type: 'array',
              admin: {
                description:
                  'Use the criteria names from the software category so comparisons line up.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [{ name: 'feature', type: 'text', required: true }, featureSupport],
                },
                { name: 'note', type: 'text' },
                sourceUrlField('sourceUrl', 'Source (documentation page)'),
              ],
            },
            {
              name: 'integrations',
              type: 'array',
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true },
                    {
                      name: 'kind',
                      type: 'select',
                      defaultValue: 'native',
                      options: [
                        { label: 'Native', value: 'native' },
                        { label: 'Partner built', value: 'partner' },
                        { label: 'API or webhook', value: 'api' },
                        { label: 'Through a connector platform', value: 'connector' },
                      ],
                    },
                  ],
                },
                sourceUrlField('sourceUrl', 'Source'),
              ],
            },
            {
              name: 'deployment',
              type: 'select',
              hasMany: true,
              options: [
                { label: 'Cloud (SaaS)', value: 'saas' },
                { label: 'Self-hosted', value: 'self-hosted' },
                { label: 'Hybrid', value: 'hybrid' },
              ],
            },
          ],
        },
        { label: 'SEO', fields: [seoGroup] },
      ],
    },
    slugField('name'),
    pathField,
    lastReviewedField,
    {
      name: 'reviewedBy',
      type: 'relationship',
      relationTo: 'authors',
      admin: { position: 'sidebar' },
    },
    createdByField,
  ],
}

export const Comparisons: CollectionConfig = {
  slug: 'comparisons',
  labels: { singular: 'Comparison', plural: 'Comparisons' },
  admin: {
    useAsTitle: 'title',
    group: 'Software intelligence',
    defaultColumns: ['title', 'category', 'lastReviewedAt', '_status'],
    preview: (doc) => (doc?.path ? `/preview?path=${encodeURIComponent(String(doc.path))}` : null),
  },
  access: {
    read: publishedOrStaff,
    create: isStaff,
    update: canEditOwnDrafts,
    delete: isAdmin,
    readVersions: isStaff,
  },
  versions: { drafts: { autosave: { interval: 2000 }, schedulePublish: true }, maxPerDoc: 30 },
  hooks: {
    beforeChange: [
      setCreatedBy,
      setPath(paths.comparison),
      requireEditorToPublish,
      ({ data, req }) => {
        if (!req.context?.seed && data._status === 'published' && !data.reviewer) {
          throw new APIError('Comparisons need a named reviewer before they go live.', 400)
        }
        return data
      },
    ],
    afterChange: [revalidateDocAndListings(['/software', '/software/[category]'])],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Comparison',
          fields: [
            { name: 'standfirst', type: 'textarea', required: true, maxLength: 320 },
            {
              name: 'category',
              type: 'relationship',
              relationTo: 'software-categories',
              required: true,
            },
            {
              name: 'products',
              type: 'relationship',
              relationTo: 'products',
              hasMany: true,
              required: true,
              minRows: 2,
              maxRows: 4,
            },
            {
              name: 'criteria',
              type: 'array',
              admin: {
                description:
                  'One row per criterion. Write each product’s assessment in plain language, based on documentation or testing.',
              },
              fields: [
                { name: 'criterion', type: 'text', required: true },
                {
                  name: 'assessments',
                  type: 'array',
                  fields: [
                    {
                      name: 'product',
                      type: 'relationship',
                      relationTo: 'products',
                      required: true,
                    },
                    { name: 'assessment', type: 'textarea', required: true },
                  ],
                },
              ],
            },
            { name: 'body', label: 'Analysis', type: 'richText', editor: editorialEditor },
            {
              name: 'bottomLine',
              type: 'textarea',
              admin: {
                description:
                  'Which buyer each product suits. Avoid declaring a winner for everyone.',
              },
            },
          ],
        },
        {
          label: 'Method and credits',
          fields: [
            {
              name: 'method',
              type: 'select',
              required: true,
              defaultValue: 'documentation',
              options: [
                {
                  label: 'Based on published documentation and vendor briefings',
                  value: 'documentation',
                },
                { label: 'Hands-on testing by our team', value: 'hands-on' },
              ],
            },
            {
              name: 'methodNotes',
              type: 'textarea',
              admin: { description: 'What we tested or read, when, and on which plans.' },
            },
            {
              name: 'authors',
              type: 'relationship',
              relationTo: 'authors',
              hasMany: true,
              required: true,
            },
            { name: 'reviewer', type: 'relationship', relationTo: 'authors' },
            { name: 'publishedAt', type: 'date' },
          ],
        },
        { label: 'SEO', fields: [seoGroup] },
      ],
    },
    slugField('title'),
    pathField,
    lastReviewedField,
    createdByField,
  ],
}
