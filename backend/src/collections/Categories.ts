import type { CollectionConfig } from 'payload'

import { anyone, isAdmin, isEditorOrAdmin } from '@/access'
import { pathField, seoGroup, slugField } from '@/fields/common'
import { LAYERS, SECTIONS } from '@/lib/constants'
import { paths } from '@/lib/urls'

/**
 * Two-level taxonomy. Top-level categories are the editorial pillars and
 * become topic hubs; children are subcategories. Keep it small: a new
 * subcategory should be justified by a steady stream of coverage.
 */
export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    useAsTitle: 'name',
    group: 'Taxonomy',
    defaultColumns: ['name', 'parent', 'section', 'layer', 'order'],
  },
  defaultSort: 'order',
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isAdmin,
  },
  hooks: {
    beforeChange: [
      async ({ data, req }) => {
        if (data.slug) data.path = paths.topic(data.slug)
        // Subcategories inherit section and layer from their pillar.
        if (data.parent) {
          const parentId = typeof data.parent === 'object' ? data.parent.id : data.parent
          const parent = await req.payload.findByID({
            collection: 'categories',
            id: parentId,
            depth: 0,
            req,
          })
          if (parent?.parent)
            throw new Error('Subcategories can only sit one level below a pillar.')
          data.section = parent?.section
          data.layer = parent?.layer
        }
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'shortName',
      type: 'text',
      admin: { description: 'Optional compact label for tight spaces.' },
    },
    slugField('name'),
    pathField,
    {
      name: 'parent',
      label: 'Parent pillar',
      type: 'relationship',
      relationTo: 'categories',
      filterOptions: { parent: { exists: false } },
      admin: { position: 'sidebar', description: 'Leave empty for a pillar.' },
    },
    {
      name: 'section',
      label: 'Navigation section',
      type: 'select',
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) =>
        siblingData?.parent || value ? true : 'Pillars need a navigation section.',
      options: Object.entries(SECTIONS).map(([value, s]) => ({ value, label: s.label })),
      admin: {
        position: 'sidebar',
        description: 'Decides the URL of articles in this pillar. Subcategories inherit it.',
        condition: (data) => !data?.parent,
      },
    },
    {
      name: 'layer',
      label: 'Stack layer',
      type: 'select',
      validate: (value: unknown, { siblingData }: { siblingData: Record<string, unknown> }) =>
        siblingData?.parent || value ? true : 'Pillars need a stack layer.',
      options: Object.entries(LAYERS).map(([value, l]) => ({ value, label: l.label })),
      admin: {
        position: 'sidebar',
        description: 'Where the pillar sits on the homepage stack map. Subcategories inherit it.',
        condition: (data) => !data?.parent,
      },
    },
    { name: 'order', type: 'number', defaultValue: 100, admin: { position: 'sidebar' } },
    {
      name: 'description',
      type: 'textarea',
      required: true,
      maxLength: 240,
      admin: {
        description: 'One or two sentences explaining what this topic covers, written for readers.',
      },
    },
    {
      name: 'image',
      label: 'Page header photo',
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'readerQuestions',
      label: 'Questions this hub answers',
      type: 'array',
      maxRows: 4,
      admin: { description: 'Shown on the hub page to orient new readers.' },
      fields: [{ name: 'question', type: 'text', required: true }],
    },
    {
      name: 'softwareCategories',
      label: 'Related software categories',
      type: 'relationship',
      relationTo: 'software-categories',
      hasMany: true,
    },
    seoGroup,
  ],
}

export const Tags: CollectionConfig = {
  slug: 'tags',
  admin: {
    useAsTitle: 'name',
    group: 'Taxonomy',
    description:
      'Tags connect related pieces across pillars. Prefer an existing tag over creating a near-duplicate.',
  },
  access: {
    read: anyone,
    create: ({ req }) => !!req.user,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data.slug) data.path = paths.tag(data.slug)
        return data
      },
    ],
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    slugField('name'),
    pathField,
    {
      name: 'kind',
      type: 'select',
      defaultValue: 'topic',
      options: [
        { label: 'Topic', value: 'topic' },
        { label: 'Company or organization', value: 'organization' },
        { label: 'Product', value: 'product' },
        { label: 'Regulation or standard', value: 'regulation' },
        { label: 'Event', value: 'event' },
      ],
    },
    { name: 'description', type: 'textarea', maxLength: 240 },
  ],
}
