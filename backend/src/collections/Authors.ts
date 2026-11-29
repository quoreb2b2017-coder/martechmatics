import type { CollectionConfig } from 'payload'

import { anyone, fieldEditorOrAdmin, isEditorOrAdmin } from '@/access'
import { simpleEditor } from '@/editor'
import { pathField, seoGroup, slugField, sourceUrlField } from '@/fields/common'
import { paths } from '@/lib/urls'

/**
 * Public bylines. A byline is either a real, identified person or an editorial
 * desk. Credentials only display once an editor has verified them.
 */
export const Authors: CollectionConfig = {
  slug: 'authors',
  admin: {
    useAsTitle: 'name',
    group: 'Editorial',
    defaultColumns: ['name', 'kind', 'jobTitle', 'credentialsVerified'],
    description:
      'Never create a profile for a person who does not exist or has not agreed to be listed.',
  },
  access: {
    read: anyone,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data.slug) data.path = paths.author(data.slug)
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
      type: 'radio',
      required: true,
      defaultValue: 'person',
      options: [
        { label: 'Person', value: 'person' },
        { label: 'Editorial desk (e.g. MartechMatics Newsroom)', value: 'desk' },
      ],
    },
    {
      name: 'relationship',
      label: 'Relationship to MartechMatics',
      type: 'select',
      defaultValue: 'staff',
      options: [
        { label: 'Staff', value: 'staff' },
        { label: 'Freelance', value: 'freelance' },
        { label: 'Outside contributor', value: 'contributor' },
      ],
      admin: { condition: (_, sibling) => sibling.kind === 'person' },
    },
    { name: 'jobTitle', type: 'text' },
    {
      name: 'shortBio',
      type: 'textarea',
      maxLength: 320,
      admin: { description: 'One or two sentences shown under articles.' },
    },
    { name: 'bio', label: 'Full biography', type: 'richText', editor: simpleEditor },
    { name: 'photo', type: 'upload', relationTo: 'media' },
    {
      name: 'expertise',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true,
    },
    {
      name: 'credentials',
      type: 'array',
      admin: {
        description: 'Qualifications, past roles or publications. Each one must be verifiable.',
      },
      fields: [
        { name: 'credential', type: 'text', required: true },
        sourceUrlField('evidenceUrl', 'Evidence link (internal check)'),
      ],
    },
    {
      name: 'credentialsVerified',
      type: 'checkbox',
      defaultValue: false,
      access: { update: fieldEditorOrAdmin },
      admin: {
        position: 'sidebar',
        description: 'Credentials appear on the site only after an editor verifies them.',
      },
    },
    {
      name: 'credentialsVerifiedAt',
      type: 'date',
      access: { update: fieldEditorOrAdmin },
      admin: { position: 'sidebar', condition: (_, sibling) => !!sibling.credentialsVerified },
    },
    {
      name: 'disclosures',
      label: 'Conflicts of interest',
      type: 'textarea',
      admin: {
        description:
          'Commercial interests readers should know about, shown on the profile and under contributed pieces.',
      },
    },
    {
      name: 'links',
      type: 'array',
      maxRows: 6,
      fields: [{ name: 'label', type: 'text', required: true }, sourceUrlField('url', 'URL')],
    },
    seoGroup,
  ],
}
