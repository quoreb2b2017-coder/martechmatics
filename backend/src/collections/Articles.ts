import type { CollectionBeforeChangeHook, CollectionConfig, Field } from 'payload'
import { APIError } from 'payload'

import { canEditEditorial, fieldStaff, isAdmin, isStaff, publishedOrStaff, roleOf } from '@/access'
import { editorialEditor } from '@/editor'
import { lastReviewedField, pathField, seoGroup, slugField, sourceUrlField } from '@/fields/common'
import { revalidateArticle, revalidateArticleDelete } from '@/hooks/revalidate'
import {
  FORMATS,
  NEWS_TYPES,
  WORKFLOW_STATUSES,
  type FormatKey,
  type Role,
  type WorkflowStatus,
} from '@/lib/constants'
import { lexicalToPlainText, readingTimeMinutes } from '@/lib/text'
import { articlePath } from '@/lib/urls'
import { checkTransition, publishProblems } from '@/lib/workflow'

const idOf = (value: unknown): number | string | undefined => {
  if (value == null) return undefined
  if (typeof value === 'object' && 'id' in (value as Record<string, unknown>))
    return (value as { id: number | string }).id
  return value as number | string
}

const isFormat = (format: FormatKey, ...keys: FormatKey[]) => keys.includes(format)

const applyEditorialRules: CollectionBeforeChangeHook = async ({
  data,
  originalDoc,
  req,
  operation,
}) => {
  const seed = req.context?.seed === true

  // Who made the piece, for author and contributor edit rights.
  if (operation === 'create' && req.user && !data.createdBy) data.createdBy = req.user.id

  // URL: section comes from the pillar.
  const categoryId = idOf(data.primaryCategory ?? originalDoc?.primaryCategory)
  if (categoryId) {
    const category = await req.payload.findByID({
      collection: 'categories',
      id: categoryId,
      depth: 0,
      req,
    })
    if (category.parent)
      throw new APIError(
        'Primary category must be a pillar. Put the narrower topic in Subcategory.',
        400,
      )
    data.section = category.section
    const subId = idOf(data.subcategory)
    if (subId) {
      const sub = await req.payload.findByID({ collection: 'categories', id: subId, depth: 0, req })
      if (idOf(sub.parent) !== category.id) {
        throw new APIError(`"${sub.name}" is not a subcategory of "${category.name}".`, 400)
      }
    }
  }
  const slug = data.slug ?? originalDoc?.slug
  if (slug) data.path = articlePath(data.section ?? originalDoc?.section, slug)

  // Reading time.
  if (data.body) data.readingTime = readingTimeMinutes(lexicalToPlainText(data.body))

  // Workflow. Published pieces can only be touched by editors and admins
  // (see canEditEditorial), so the checks here cover status moves and publishing.
  const from = (originalDoc?.workflowStatus ?? 'draft') as WorkflowStatus
  const requested = (data.workflowStatus ?? from) as WorkflowStatus
  const publishing = data._status === 'published'

  // Scheduled publishing runs as a background job without a signed-in user.
  // Only editors can schedule, so a scheduled piece carries that authority.
  // The AI studio only gets writer rights. The one exception is autopublish, set by
  // runQueueItem after its automatic check, when STUDIO_AUTOPUBLISH is on.
  const role: Role | null =
    req.context?.studio === true
      ? req.context.autopublish === true
        ? 'editor'
        : 'author'
      : req.user
        ? roleOf(req.user)
        : from === 'scheduled'
          ? 'editor'
          : null

  if (!seed) {
    const transition = checkTransition(role, from, requested)
    if (!transition.ok) throw new APIError(transition.reason, 403)

    if (publishing) {
      const problems = publishProblems(role, {
        format: data.format,
        workflowStatus: requested,
        reviewer: data.reviewer,
        editor: data.editor,
        isOriginalResearch: data.research?.isOriginalResearch,
        methodologySummary: data.research?.methodologySummary,
        sponsorshipStatus: data.sponsorship?.status,
        sponsorName: data.sponsorship?.sponsorName,
        sources: data.sources,
      })
      if (problems.length)
        throw new APIError(`This article cannot be published yet. ${problems.join(' ')}`, 400)
    }
  }
  data.workflowStatus =
    publishing && (requested === 'approved' || requested === 'scheduled') ? 'published' : requested

  // Dates.
  if (publishing && !data.publishedAt) data.publishedAt = new Date().toISOString()

  if (data.markSubstantiveUpdate) {
    const note = (data.updateNote ?? '').trim()
    if (!note)
      throw new APIError('Describe what changed in "Update note" so readers can see it.', 400)
    const now = new Date().toISOString()
    data.lastSubstantiveUpdateAt = now
    data.updateLog = [...(data.updateLog ?? originalDoc?.updateLog ?? []), { date: now, note }]
    if (data.workflowStatus === 'published') data.workflowStatus = 'updated'
    data.markSubstantiveUpdate = false
    data.updateNote = ''
  }

  return data
}

/* ------------------------------------------------------------------ */
/* Field groups                                                        */
/* ------------------------------------------------------------------ */

const contentFields: Field[] = [
  {
    name: 'standfirst',
    type: 'textarea',
    required: true,
    maxLength: 320,
    admin: {
      description:
        'One or two sentences under the headline: what happened or what the reader will learn, and why it matters.',
    },
  },
  {
    name: 'featuredImage',
    type: 'upload',
    relationTo: 'media',
    admin: { description: 'Alternative text, credit and license come from the media record.' },
  },
  {
    name: 'bodyImage',
    label: 'Photo inside the article',
    type: 'upload',
    relationTo: 'media',
    admin: { description: 'Shown partway through the text, before the middle heading.' },
  },
  { name: 'body', type: 'richText', editor: editorialEditor, required: true },
  {
    name: 'keyTakeaways',
    type: 'array',
    maxRows: 5,
    admin: {
      description: 'Optional. Shown near the top of analysis and resource pieces.',
      condition: (data) => !['breaking-news', 'news', 'opinion'].includes(data?.format),
    },
    fields: [{ name: 'point', type: 'text', required: true }],
  },
]

const formatFields: Field[] = [
  {
    name: 'format',
    label: 'Content format',
    type: 'select',
    required: true,
    defaultValue: 'news',
    options: Object.entries(FORMATS).map(([value, f]) => ({ value, label: f.label })),
    admin: { description: 'Decides the page template, labels and structured data.' },
  },
  {
    name: 'newsType',
    type: 'select',
    options: Object.entries(NEWS_TYPES).map(([value, label]) => ({ value, label })),
    admin: { condition: (data) => FORMATS[data?.format as FormatKey]?.family === 'news' },
  },
  {
    name: 'isDeveloping',
    label: 'Developing story',
    type: 'checkbox',
    defaultValue: false,
    admin: {
      condition: (data) => data?.format === 'breaking-news',
      description: 'Shows a notice that the story is being updated as details are confirmed.',
    },
  },
  {
    name: 'interview',
    type: 'group',
    admin: { condition: (data) => isFormat(data?.format, 'interview') },
    fields: [
      { name: 'intervieweeName', type: 'text', required: true },
      { name: 'intervieweeRole', label: 'Role and organization', type: 'text', required: true },
      { name: 'conductedOn', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
      {
        name: 'method',
        type: 'select',
        options: [
          { label: 'Video call', value: 'video' },
          { label: 'Phone', value: 'phone' },
          { label: 'In person', value: 'in-person' },
          { label: 'Email', value: 'email' },
        ],
      },
      {
        name: 'editNote',
        type: 'text',
        defaultValue: 'This interview has been edited for length and clarity.',
      },
      {
        name: 'recordingOnFile',
        label: 'Recording or notes kept on file',
        type: 'checkbox',
        access: { read: fieldStaff },
      },
    ],
  },
  {
    name: 'caseStudy',
    type: 'group',
    admin: { condition: (data) => isFormat(data?.format, 'case-study') },
    fields: [
      { name: 'organization', type: 'text', required: true },
      { name: 'context', label: 'Situation', type: 'textarea' },
      { name: 'approach', type: 'textarea' },
      {
        name: 'outcome',
        type: 'textarea',
        admin: { description: 'Only outcomes the organization has confirmed on the record.' },
      },
      {
        name: 'permissionConfirmed',
        label: 'Organization agreed to be named',
        type: 'checkbox',
        access: { read: fieldStaff },
      },
    ],
  },
  {
    name: 'research',
    type: 'group',
    admin: { condition: (data) => isFormat(data?.format, 'research') },
    fields: [
      {
        name: 'isOriginalResearch',
        label: 'MartechMatics conducted this research',
        type: 'checkbox',
        defaultValue: false,
        admin: {
          description:
            'Only tick this if we designed and ran the research ourselves. Coverage of someone else’s study is news or analysis.',
        },
      },
      {
        name: 'methodologySummary',
        type: 'textarea',
        admin: { description: 'Who, how many, when and how. Shown at the top of the report.' },
      },
      { name: 'sampleDescription', type: 'text' },
      { name: 'fieldworkDates', type: 'text' },
      { name: 'methodologyDetails', type: 'richText', editor: editorialEditor },
      { name: 'limitations', type: 'textarea' },
      { name: 'dataAvailability', type: 'textarea' },
    ],
  },
]

const creditFields: Field[] = [
  {
    name: 'primaryCategory',
    label: 'Primary category (pillar)',
    type: 'relationship',
    relationTo: 'categories',
    required: true,
    filterOptions: { parent: { exists: false } },
  },
  {
    name: 'subcategory',
    type: 'relationship',
    relationTo: 'categories',
    filterOptions: ({ siblingData }) => {
      const parent = idOf((siblingData as Record<string, unknown>)?.primaryCategory)
      return parent ? { parent: { equals: parent } } : { parent: { exists: true } }
    },
  },
  { name: 'tags', type: 'relationship', relationTo: 'tags', hasMany: true },
  {
    name: 'softwareCategories',
    label: 'Software categories covered',
    type: 'relationship',
    relationTo: 'software-categories',
    hasMany: true,
    admin: { description: 'Connects buying guides and software coverage to the software section.' },
  },
  {
    name: 'authors',
    type: 'relationship',
    relationTo: 'authors',
    hasMany: true,
    required: true,
    minRows: 1,
    admin: { description: 'Real people or an editorial desk. Never invent a byline.' },
  },
  {
    name: 'editor',
    type: 'relationship',
    relationTo: 'authors',
    admin: { description: 'The editor who edited the piece. Shown as "Edited by".' },
  },
  {
    name: 'reviewer',
    type: 'relationship',
    relationTo: 'authors',
    admin: { description: 'Subject-matter reviewer or fact-checker. Shown as "Reviewed by".' },
  },
  {
    name: 'related',
    label: 'Related content',
    type: 'relationship',
    relationTo: 'articles',
    hasMany: true,
    maxRows: 4,
    filterOptions: ({ id }) => ({ id: { not_equals: id } }),
    admin: { description: 'Leave blank to pick related pieces automatically from the same topic.' },
  },
]

const sourceFields: Field[] = [
  {
    name: 'sources',
    label: 'Sources and references',
    type: 'array',
    admin: {
      description:
        'Primary sources first: announcements, filings, documentation, direct interviews. News stories need at least one.',
    },
    fields: [
      {
        type: 'row',
        fields: [
          { name: 'title', type: 'text', required: true },
          { name: 'publisher', type: 'text' },
        ],
      },
      sourceUrlField('url', 'Link'),
      {
        type: 'row',
        fields: [
          {
            name: 'kind',
            type: 'select',
            defaultValue: 'primary',
            options: [
              { label: 'Primary source', value: 'primary' },
              { label: 'Independent verification', value: 'independent' },
              { label: 'Background', value: 'background' },
              { label: 'Interview', value: 'interview' },
            ],
          },
          { name: 'accessedOn', type: 'date', admin: { date: { pickerAppearance: 'dayOnly' } } },
        ],
      },
    ],
  },
]

const commercialFields: Field[] = [
  {
    name: 'sponsorship',
    type: 'group',
    fields: [
      {
        name: 'status',
        label: 'Sponsorship status',
        type: 'radio',
        defaultValue: 'none',
        options: [
          { label: 'Editorial (not sponsored)', value: 'none' },
          { label: 'Sponsored (paid, labeled as sponsored)', value: 'sponsored' },
          { label: 'Partner (supported, editors keep control)', value: 'partner' },
        ],
      },
      { name: 'sponsorName', type: 'text', admin: { condition: (_, s) => s?.status !== 'none' } },
      sourceUrlField('sponsorUrl', 'Sponsor website'),
      {
        name: 'disclosureText',
        type: 'textarea',
        admin: {
          condition: (_, s) => s?.status !== 'none',
          description: 'Optional. Replaces the standard disclosure wording.',
        },
      },
    ],
  },
  {
    name: 'affiliate',
    label: 'Affiliate disclosure',
    type: 'group',
    fields: [
      {
        name: 'hasAffiliateLinks',
        type: 'checkbox',
        defaultValue: false,
        admin: {
          description:
            'The disclosure also turns on automatically when a link in the body is marked as an affiliate link.',
        },
      },
      { name: 'note', type: 'textarea', admin: { description: 'Optional custom wording.' } },
    ],
  },
  {
    name: 'aiAssistance',
    label: 'AI-assisted production',
    type: 'group',
    admin: {
      description:
        'Our policy requires disclosure when AI tools materially shaped the published text.',
    },
    fields: [
      { name: 'used', type: 'checkbox', defaultValue: false },
      { name: 'description', type: 'textarea', admin: { condition: (_, s) => !!s?.used } },
    ],
  },
]

const correctionFields: Field[] = [
  {
    name: 'corrections',
    type: 'array',
    admin: {
      description:
        'Corrections stay on the page permanently. Describe what was wrong and what is now correct.',
    },
    fields: [
      {
        type: 'row',
        fields: [
          {
            name: 'date',
            type: 'date',
            required: true,
            defaultValue: () => new Date().toISOString(),
          },
          {
            name: 'kind',
            type: 'select',
            defaultValue: 'correction',
            options: [
              { label: 'Correction', value: 'correction' },
              { label: 'Clarification', value: 'clarification' },
              { label: 'Editor’s note', value: 'note' },
            ],
          },
        ],
      },
      { name: 'note', type: 'textarea', required: true },
    ],
  },
  {
    name: 'markSubstantiveUpdate',
    label: 'This save is a substantive update',
    type: 'checkbox',
    defaultValue: false,
    admin: {
      description:
        'Tick for new facts or changed conclusions, not for typo fixes. Sets the "Updated" date readers see.',
    },
  },
  {
    name: 'updateNote',
    type: 'text',
    admin: {
      condition: (data) => !!data?.markSubstantiveUpdate,
      description: 'Shown to readers, e.g. "Adds the company’s response."',
    },
  },
  {
    name: 'updateLog',
    type: 'array',
    admin: {
      readOnly: true,
      description: 'Written automatically when a substantive update is saved.',
    },
    fields: [
      { name: 'date', type: 'date' },
      { name: 'note', type: 'text' },
    ],
  },
]

/* ------------------------------------------------------------------ */
/* Collection                                                          */
/* ------------------------------------------------------------------ */

export const Articles: CollectionConfig = {
  slug: 'articles',
  labels: { singular: 'Article', plural: 'Articles' },
  admin: {
    useAsTitle: 'title',
    group: 'Editorial',
    defaultColumns: [
      'title',
      'format',
      'primaryCategory',
      'workflowStatus',
      'publishedAt',
      'starterContent',
    ],
    listSearchableFields: ['title', 'standfirst', 'slug'],
    description: 'News, analysis, opinion, guides, research and software coverage.',
    preview: (doc) => (doc?.path ? `/preview?path=${encodeURIComponent(String(doc.path))}` : null),
  },
  defaultSort: '-publishedAt',
  access: {
    read: publishedOrStaff,
    create: isStaff,
    update: canEditEditorial,
    delete: isAdmin,
    readVersions: isStaff,
  },
  versions: {
    drafts: { autosave: { interval: 2000 }, schedulePublish: true },
    maxPerDoc: 50,
  },
  hooks: {
    beforeChange: [applyEditorialRules],
    afterChange: [revalidateArticle],
    afterDelete: [revalidateArticleDelete],
  },
  fields: [
    {
      name: 'title',
      label: 'Headline',
      type: 'text',
      required: true,
      maxLength: 140,
      admin: {
        description: 'Descriptive and specific. Say what happened or what the piece explains.',
      },
    },
    {
      type: 'tabs',
      tabs: [
        { label: 'Content', fields: contentFields },
        { label: 'Format', fields: formatFields },
        { label: 'Topics and credits', fields: creditFields },
        { label: 'Sources', fields: sourceFields },
        { label: 'Disclosures', fields: commercialFields },
        { label: 'Corrections and updates', fields: correctionFields },
        { label: 'SEO', fields: [seoGroup] },
      ],
    },
    // Sidebar
    slugField('title'),
    pathField,
    {
      name: 'section',
      type: 'text',
      admin: { position: 'sidebar', readOnly: true, description: 'Set by the primary category.' },
    },
    {
      name: 'workflowStatus',
      label: 'Editorial status',
      type: 'select',
      required: true,
      defaultValue: 'draft',
      index: true,
      options: Object.entries(WORKFLOW_STATUSES).map(([value, label]) => ({ value, label })),
      admin: {
        position: 'sidebar',
        description:
          'Draft, review, fact-check and legal review happen before approval. Only editors publish.',
      },
    },
    {
      name: 'publishedAt',
      label: 'Original publication date',
      type: 'date',
      index: true,
      admin: {
        position: 'sidebar',
        date: { pickerAppearance: 'dayAndTime' },
        description: 'Set automatically on first publish.',
      },
    },
    {
      name: 'lastSubstantiveUpdateAt',
      label: 'Last substantive update',
      type: 'date',
      admin: { position: 'sidebar', readOnly: true, date: { pickerAppearance: 'dayAndTime' } },
    },
    lastReviewedField,
    {
      name: 'readingTime',
      label: 'Reading time (minutes)',
      type: 'number',
      admin: { position: 'sidebar', readOnly: true },
    },
    {
      name: 'starterContent',
      label: 'Starter content: needs sign-off',
      type: 'checkbox',
      defaultValue: false,
      access: { read: fieldStaff },
      admin: {
        position: 'sidebar',
        description:
          'Set on pieces created by the setup script. An editor must review, edit and untick before launch.',
      },
    },
    {
      name: 'internalNotes',
      type: 'textarea',
      access: { read: fieldStaff },
      admin: {
        position: 'sidebar',
        description: 'Visible to staff only. Fact-check notes, source contacts, legal flags.',
      },
    },
    {
      name: 'createdBy',
      type: 'relationship',
      relationTo: 'users',
      access: { read: fieldStaff, update: () => false },
      admin: { position: 'sidebar', readOnly: true },
    },
  ],
}
