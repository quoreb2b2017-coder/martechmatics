import type { Field, FieldHook } from 'payload'

import { RESERVED_SLUGS } from '@/lib/constants'
import { slugify } from '@/lib/text'

const formatSlug =
  (sourceField: string): FieldHook =>
  ({ value, data, originalDoc }) => {
    if (typeof value === 'string' && value.trim()) return slugify(value)
    const source = data?.[sourceField] ?? originalDoc?.[sourceField]
    return typeof source === 'string' ? slugify(source) : value
  }

export function slugField(sourceField = 'title', options: { reserved?: boolean } = {}): Field {
  return {
    name: 'slug',
    type: 'text',
    index: true,
    unique: true,
    required: true,
    admin: {
      position: 'sidebar',
      description:
        'URL segment. Leave blank to generate it from the title. Changing it after publication breaks existing links.',
    },
    hooks: { beforeValidate: [formatSlug(sourceField)] },
    validate: (value: unknown) => {
      if (typeof value !== 'string' || !value) return 'A slug is required.'
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value))
        return 'Use lowercase letters, numbers and single hyphens.'
      if (options.reserved && RESERVED_SLUGS.includes(value))
        return `"${value}" is reserved by the site structure. Choose another slug.`
      return true
    },
  }
}

/** Read-only computed public path, kept in sync by collection hooks. */
export const pathField: Field = {
  name: 'path',
  type: 'text',
  index: true,
  admin: {
    position: 'sidebar',
    readOnly: true,
    description: 'Public URL path, computed on save.',
  },
}

export const seoGroup: Field = {
  name: 'seo',
  label: 'Search and social',
  type: 'group',
  admin: {
    description:
      'Optional overrides. When blank, the headline, standfirst and featured image are used.',
  },
  fields: [
    {
      name: 'title',
      label: 'SEO title',
      type: 'text',
      maxLength: 70,
      admin: { description: 'Shown in search results. Aim for 50 to 60 characters.' },
    },
    {
      name: 'description',
      label: 'Meta description',
      type: 'textarea',
      maxLength: 170,
      admin: {
        description: 'Aim for 120 to 160 characters that describe what the reader will learn.',
      },
    },
    {
      name: 'canonicalUrl',
      label: 'Canonical URL',
      type: 'text',
      admin: {
        description:
          'Only set this when the piece was first published elsewhere, such as a syndicated contribution.',
      },
      validate: (value: unknown) => {
        if (!value) return true
        try {
          const url = new URL(String(value))
          return url.protocol === 'https:' || 'Use a full https URL.'
        } catch {
          return 'Use a full https URL.'
        }
      },
    },
    {
      name: 'socialImage',
      label: 'Social image',
      type: 'upload',
      relationTo: 'media',
      admin: { description: '1200 by 630 pixels works best.' },
    },
    {
      name: 'noIndex',
      label: 'Hide from search engines',
      type: 'checkbox',
      defaultValue: false,
    },
  ],
}

export const lastReviewedField: Field = {
  name: 'lastReviewedAt',
  label: 'Last reviewed',
  type: 'date',
  admin: {
    position: 'sidebar',
    date: { pickerAppearance: 'dayOnly' },
    description: 'The date an editor last checked that this page is still accurate.',
  },
}

export const sourceUrlField = (name = 'sourceUrl', label = 'Source URL'): Field => ({
  name,
  label,
  type: 'text',
  validate: (value: unknown) => {
    if (!value) return true
    try {
      const url = new URL(String(value))
      return ['http:', 'https:'].includes(url.protocol) || 'Use a full http or https URL.'
    } catch {
      return 'Use a full http or https URL.'
    }
  },
})
