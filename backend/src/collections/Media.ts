import type { CollectionConfig } from 'payload'

import { anyone, isEditorOrAdmin, isStaff } from '@/access'
import { sourceUrlField } from '@/fields/common'

export const Media: CollectionConfig = {
  slug: 'media',
  admin: {
    group: 'Content',
    defaultColumns: ['filename', 'alt', 'license', 'credit'],
    description: 'Every image needs alternative text and a license record before it can be used.',
  },
  access: {
    read: anyone,
    create: isStaff,
    update: isStaff,
    delete: isEditorOrAdmin,
  },
  upload: {
    // SVG uploads are excluded on purpose: they can carry scripts.
    mimeTypes: ['image/png', 'image/jpeg', 'image/webp', 'image/avif'],
    focalPoint: true,
    imageSizes: [
      { name: 'thumb', width: 480, height: 320, position: 'centre' },
      { name: 'card', width: 960, height: 600, position: 'centre' },
      { name: 'hero', width: 1800, height: undefined },
      { name: 'og', width: 1200, height: 630, position: 'centre' },
    ],
    adminThumbnail: 'thumb',
  },
  fields: [
    {
      name: 'alt',
      label: 'Alternative text',
      type: 'text',
      required: true,
      admin: {
        description:
          'Describe what the image shows for readers who cannot see it. Leave out "image of".',
      },
    },
    { name: 'caption', type: 'textarea' },
    {
      type: 'row',
      fields: [
        {
          name: 'credit',
          type: 'text',
          admin: { description: 'Shown under the image, e.g. photographer or "MartechMatics".' },
        },
        sourceUrlField('creditUrl', 'Credit link'),
      ],
    },
    {
      name: 'license',
      type: 'select',
      required: true,
      defaultValue: 'owned',
      options: [
        { label: 'Created by MartechMatics', value: 'owned' },
        { label: 'Licensed stock (license on file)', value: 'licensed' },
        { label: 'Company press kit or supplied for coverage', value: 'press' },
        { label: 'Screenshot for review or commentary', value: 'screenshot' },
        { label: 'Creative Commons', value: 'creative-commons' },
        { label: 'Public domain', value: 'public-domain' },
      ],
    },
    {
      name: 'licenseNotes',
      type: 'textarea',
      admin: {
        description: 'License ID, terms, expiry, or the Creative Commons version. Internal only.',
      },
    },
  ],
}
