import type { CollectionConfig } from 'payload'
import { APIError } from 'payload'

import { canEditOwnDrafts, fieldStaff, hasRole, isAdmin, isStaff, publishedOrStaff } from '@/access'
import { editorialEditor } from '@/editor'
import { createdByField, setCreatedBy } from '@/fields/createdBy'
import { lastReviewedField, pathField, seoGroup, slugField } from '@/fields/common'
import { revalidateDocAndListings } from '@/hooks/revalidate'
import { paths } from '@/lib/urls'

export const GlossaryTerms: CollectionConfig = {
  slug: 'glossary-terms',
  labels: { singular: 'Glossary term', plural: 'Glossary' },
  admin: {
    useAsTitle: 'term',
    group: 'Editorial',
    defaultColumns: ['term', 'category', 'lastReviewedAt', '_status'],
    preview: (doc) => (doc?.path ? `/preview?path=${encodeURIComponent(String(doc.path))}` : null),
  },
  defaultSort: 'term',
  access: {
    read: publishedOrStaff,
    create: isStaff,
    update: canEditOwnDrafts,
    delete: isAdmin,
    readVersions: isStaff,
  },
  versions: { drafts: { autosave: { interval: 2000 } }, maxPerDoc: 20 },
  hooks: {
    beforeChange: [
      setCreatedBy,
      ({ data, req }) => {
        if (data.slug) data.path = paths.glossary(data.slug)
        if (
          !req.context?.seed &&
          data._status === 'published' &&
          !hasRole(req.user, 'admin', 'editor')
        ) {
          throw new APIError('Only editors can publish glossary entries.', 403)
        }
        if (data._status === 'published' && !data.publishedAt)
          data.publishedAt = new Date().toISOString()
        return data
      },
    ],
    afterChange: [revalidateDocAndListings(['/glossary', '/resources'])],
  },
  fields: [
    { name: 'term', type: 'text', required: true },
    {
      name: 'abbreviation',
      type: 'text',
      admin: { description: 'For example "MQL". Shown next to the term and used in search.' },
    },
    {
      name: 'shortDefinition',
      type: 'textarea',
      required: true,
      maxLength: 300,
      admin: {
        description:
          'One or two plain sentences. This is what search engines and the glossary index show.',
      },
    },
    {
      name: 'image',
      label: 'Header photo',
      type: 'upload',
      relationTo: 'media',
    },
    { name: 'body', label: 'Explanation', type: 'richText', editor: editorialEditor },
    { name: 'category', type: 'relationship', relationTo: 'categories' },
    {
      name: 'relatedTerms',
      type: 'relationship',
      relationTo: 'glossary-terms',
      hasMany: true,
      maxRows: 6,
    },
    {
      name: 'relatedArticles',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
      maxRows: 4,
    },
    { name: 'authors', type: 'relationship', relationTo: 'authors', hasMany: true },
    seoGroup,
    slugField('term'),
    pathField,
    { name: 'publishedAt', type: 'date', admin: { position: 'sidebar' } },
    lastReviewedField,
    {
      name: 'starterContent',
      label: 'Starter content: needs sign-off',
      type: 'checkbox',
      defaultValue: false,
      access: { read: fieldStaff },
      admin: { position: 'sidebar' },
    },
    createdByField,
  ],
}
