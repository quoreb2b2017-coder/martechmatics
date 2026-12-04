import type { CollectionConfig } from 'payload'

import { isAdmin, isEditorOrAdmin } from '@/access'
import { createdByField, setCreatedBy } from '@/fields/createdBy'
import { FORMATS } from '@/lib/constants'
import { QUEUE_STATUSES, STUDIO_FORMATS, STUDIO_TONES } from '@/lib/studio'

/** Topics waiting for, or produced by, the AI content studio. */
export const ContentQueue: CollectionConfig = {
  slug: 'content-queue',
  labels: { singular: 'Queued topic', plural: 'Content queue' },
  admin: {
    useAsTitle: 'topic',
    group: 'AI studio',
    defaultColumns: ['topic', 'pillar', 'format', 'status', 'article', 'createdAt'],
    description:
      'Topics you add become drafts for review. Topics automation finds may publish by themselves.',
  },
  access: {
    read: isEditorOrAdmin,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isEditorOrAdmin,
  },
  defaultSort: '-createdAt',
  hooks: { beforeChange: [setCreatedBy] },
  fields: [
    { name: 'topic', type: 'text', required: true, maxLength: 240 },
    {
      name: 'keywords',
      type: 'text',
      maxLength: 300,
      admin: { description: 'Comma separated.' },
    },
    {
      name: 'pillar',
      type: 'relationship',
      relationTo: 'categories',
      required: true,
      filterOptions: { parent: { exists: false } },
    },
    {
      name: 'format',
      type: 'select',
      required: true,
      defaultValue: 'guide',
      options: STUDIO_FORMATS.map((value) => ({ value, label: FORMATS[value].label })),
    },
    {
      name: 'tone',
      type: 'select',
      required: true,
      defaultValue: 'professional',
      options: Object.entries(STUDIO_TONES).map(([value, t]) => ({ value, label: t.label })),
    },
    { name: 'instructions', type: 'textarea', maxLength: 2000 },
    { name: 'withImage', label: 'Create a cover image', type: 'checkbox', defaultValue: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'queued',
      index: true,
      options: Object.entries(QUEUE_STATUSES).map(([value, label]) => ({ value, label })),
      admin: { position: 'sidebar' },
    },
    {
      name: 'article',
      type: 'relationship',
      relationTo: 'articles',
      admin: { position: 'sidebar', readOnly: true },
    },
    { name: 'error', type: 'textarea', admin: { position: 'sidebar', readOnly: true } },
    { name: 'startedAt', type: 'date', admin: { position: 'sidebar', readOnly: true } },
    { name: 'model', type: 'text', admin: { position: 'sidebar', readOnly: true } },
    { name: 'inputTokens', type: 'number', admin: { position: 'sidebar', readOnly: true } },
    { name: 'outputTokens', type: 'number', admin: { position: 'sidebar', readOnly: true } },
    {
      name: 'autopilot',
      label: 'Found by automation',
      type: 'checkbox',
      defaultValue: false,
      // Set by the server only: it is what allows a piece to publish unreviewed.
      access: { create: () => false, update: () => false },
      admin: { position: 'sidebar', readOnly: true },
    },
    { name: 'research', type: 'textarea', admin: { readOnly: true } },
    {
      name: 'sources',
      type: 'json',
      access: { create: () => false, update: () => false },
      admin: { readOnly: true },
    },
    createdByField,
  ],
}

/**
 * First-party page views, recorded only after a reader accepts analytics.
 * No IP address, email or form input is stored.
 */
export const SiteEvents: CollectionConfig = {
  slug: 'site-events',
  admin: { hidden: true },
  access: {
    read: isEditorOrAdmin,
    create: () => false, // written only by /api/public/event
    update: () => false,
    delete: isAdmin,
  },
  fields: [
    { name: 'path', type: 'text', required: true, index: true },
    { name: 'visitor', type: 'text', required: true },
    { name: 'session', type: 'text', required: true },
    { name: 'source', type: 'text' },
    { name: 'channel', type: 'text' },
    { name: 'campaign', type: 'text' },
    { name: 'device', type: 'text' },
    { name: 'country', type: 'text' },
  ],
}

/** Proof of cookie choices. No IP address, account or analytics id is stored. */
export const ConsentRecords: CollectionConfig = {
  slug: 'consent-records',
  labels: { singular: 'Consent record', plural: 'Consent records' },
  admin: {
    useAsTitle: 'receipt',
    group: 'Audience',
    defaultColumns: ['receipt', 'action', 'analytics', 'advertising', 'gpc', 'createdAt'],
    description: 'Cookie choices made on the site. Kept for two years, then deleted automatically.',
  },
  access: {
    read: isEditorOrAdmin,
    create: () => false, // written only by /api/public/event
    update: () => false,
    delete: isAdmin,
  },
  fields: [
    { name: 'receipt', type: 'text', required: true, index: true },
    {
      name: 'action',
      type: 'select',
      required: true,
      options: [
        { label: 'Accepted all', value: 'accept-all' },
        { label: 'Rejected all', value: 'reject-all' },
        { label: 'Custom choice', value: 'custom' },
        { label: 'Withdrew consent', value: 'withdraw' },
      ],
    },
    { name: 'version', type: 'number', required: true },
    { name: 'analytics', type: 'checkbox', defaultValue: false },
    { name: 'advertising', type: 'checkbox', defaultValue: false },
    { name: 'gpc', label: 'Global Privacy Control', type: 'checkbox', defaultValue: false },
    { name: 'path', type: 'text' },
    { name: 'device', type: 'text' },
    { name: 'country', type: 'text' },
  ],
}
