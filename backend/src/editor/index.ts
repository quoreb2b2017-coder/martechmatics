import type { Block } from 'payload'
import {
  BlocksFeature,
  ChecklistFeature,
  EXPERIMENTAL_TableFeature,
  FixedToolbarFeature,
  HeadingFeature,
  HorizontalRuleFeature,
  LinkFeature,
  UploadFeature,
  lexicalEditor,
} from '@payloadcms/richtext-lexical'

import { sourceUrlField } from '@/fields/common'

/* ------------------------------------------------------------------ */
/* Custom blocks available inside rich text                            */
/* ------------------------------------------------------------------ */

export const PullQuoteBlock: Block = {
  slug: 'pullQuote',
  labels: { singular: 'Pull quote', plural: 'Pull quotes' },
  fields: [
    {
      name: 'quote',
      type: 'textarea',
      required: true,
      admin: {
        description:
          'Use exact words that appear in the article or come from a recorded, attributable source. Never paraphrase inside quotation marks.',
      },
    },
    {
      name: 'attribution',
      type: 'text',
      required: true,
      admin: { description: 'Who said or wrote it.' },
    },
    { name: 'attributionRole', label: 'Role and organization', type: 'text' },
    sourceUrlField('sourceUrl', 'Source link (if published elsewhere)'),
  ],
}

export const CalloutBlock: Block = {
  slug: 'callout',
  labels: { singular: 'Callout', plural: 'Callouts' },
  fields: [
    {
      name: 'variant',
      type: 'select',
      defaultValue: 'note',
      options: [
        { label: 'Note', value: 'note' },
        { label: 'Definition', value: 'definition' },
        { label: 'Practical tip', value: 'tip' },
        { label: 'Watch out', value: 'caution' },
      ],
    },
    { name: 'title', type: 'text' },
    { name: 'body', type: 'textarea', required: true },
  ],
}

export const ChartBlock: Block = {
  slug: 'chart',
  labels: { singular: 'Chart or illustration', plural: 'Charts and illustrations' },
  fields: [
    { name: 'image', type: 'upload', relationTo: 'media', required: true },
    { name: 'title', type: 'text', required: true },
    { name: 'caption', type: 'textarea' },
    {
      name: 'dataSource',
      label: 'Data source',
      type: 'text',
      required: true,
      admin: {
        description:
          'Where the data comes from. Write "MartechMatics illustration" for conceptual diagrams that contain no data.',
      },
    },
    sourceUrlField('dataSourceUrl', 'Data source link'),
    {
      name: 'longDescription',
      label: 'Text description for screen readers',
      type: 'textarea',
      admin: {
        description:
          'Describe what the chart shows, including the key values, so readers who cannot see it get the same information.',
      },
    },
  ],
}

export const InterviewExchangeBlock: Block = {
  slug: 'qa',
  labels: { singular: 'Interview exchange', plural: 'Interview exchanges' },
  fields: [
    { name: 'question', type: 'textarea', required: true },
    {
      name: 'speaker',
      type: 'text',
      required: true,
      admin: {
        description: 'Name of the person answering, exactly as introduced in the standfirst.',
      },
    },
    { name: 'answer', type: 'textarea', required: true },
  ],
}

export const editorialBlocks = [PullQuoteBlock, CalloutBlock, ChartBlock, InterviewExchangeBlock]

const LINKABLE = [
  'articles',
  'pages',
  'glossary-terms',
  'vendors',
  'products',
  'comparisons',
  'authors',
  'categories',
] as const

/**
 * The shared rich-text editor for editorial content. Headings are limited to
 * h2 to h4 because the page template owns the h1.
 */
export const editorialEditor = lexicalEditor({
  features: ({ defaultFeatures }) => [
    ...defaultFeatures.filter(
      (f) => !['heading', 'link', 'upload', 'relationship'].includes(f.key),
    ),
    HeadingFeature({ enabledHeadingSizes: ['h2', 'h3', 'h4'] }),
    LinkFeature({
      enabledCollections: [...LINKABLE],
      fields: ({ defaultFields }) => [
        ...defaultFields,
        {
          name: 'sponsored',
          label: 'Affiliate or paid link',
          type: 'checkbox',
          defaultValue: false,
          admin: {
            description: 'Adds rel="sponsored" and shows the affiliate disclosure on the page.',
          },
        },
      ],
    }),
    UploadFeature({
      collections: {
        media: {
          fields: [{ name: 'caption', type: 'textarea' }],
        },
      },
    }),
    HorizontalRuleFeature(),
    ChecklistFeature(),
    EXPERIMENTAL_TableFeature(),
    BlocksFeature({ blocks: editorialBlocks }),
    FixedToolbarFeature(),
  ],
})

/** A lighter editor for bios and short notes. */
export const simpleEditor = lexicalEditor({
  features: ({ defaultFeatures }) =>
    defaultFeatures.filter((f) =>
      ['paragraph', 'bold', 'italic', 'link', 'unorderedList', 'orderedList'].includes(f.key),
    ),
})
