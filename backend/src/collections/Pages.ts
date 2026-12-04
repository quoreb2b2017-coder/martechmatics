import type { CollectionConfig } from 'payload'

import { fieldStaff, isAdmin, isEditorOrAdmin, publishedOrStaff } from '@/access'
import { editorialEditor } from '@/editor'
import { lastReviewedField, pathField, seoGroup, slugField } from '@/fields/common'
import { revalidateEverythingOnChange } from '@/hooks/revalidate'
import { paths } from '@/lib/urls'

/**
 * Company, editorial-policy and legal pages. Served at /{slug}. Policy pages
 * show their "last reviewed" date so readers can see they are maintained.
 */
export const Pages: CollectionConfig = {
  slug: 'pages',
  admin: {
    useAsTitle: 'title',
    group: 'Site',
    defaultColumns: ['title', 'group', 'lastReviewedAt', 'needsLegalReview', '_status'],
    preview: (doc) => (doc?.path ? `/preview?path=${encodeURIComponent(String(doc.path))}` : null),
  },
  access: {
    read: publishedOrStaff,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isAdmin,
    readVersions: isEditorOrAdmin,
  },
  versions: { drafts: true, maxPerDoc: 30 },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data.slug) data.path = paths.page(data.slug)
        return data
      },
    ],
    afterChange: [revalidateEverythingOnChange],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    { name: 'summary', type: 'textarea', maxLength: 300 },
    {
      name: 'image',
      label: 'Header photo',
      type: 'upload',
      relationTo: 'media',
    },
    { name: 'body', type: 'richText', editor: editorialEditor },
    seoGroup,
    slugField('title', { reserved: true }),
    pathField,
    {
      name: 'group',
      type: 'select',
      required: true,
      defaultValue: 'company',
      options: [
        { label: 'About and company', value: 'company' },
        { label: 'Editorial policy', value: 'editorial' },
        { label: 'Legal', value: 'legal' },
      ],
      admin: {
        position: 'sidebar',
        description: 'Decides where the page is listed in the footer.',
      },
    },
    {
      name: 'template',
      type: 'select',
      defaultValue: 'standard',
      options: [
        { label: 'Standard', value: 'standard' },
        { label: 'Contact the newsroom (adds the contact form)', value: 'contact' },
        { label: 'Advertise (adds the advertising enquiry form)', value: 'advertise' },
      ],
      admin: { position: 'sidebar' },
    },
    { name: 'order', type: 'number', defaultValue: 100, admin: { position: 'sidebar' } },
    lastReviewedField,
    {
      name: 'needsLegalReview',
      label: 'Needs legal review',
      type: 'checkbox',
      defaultValue: false,
      access: { read: fieldStaff },
      admin: {
        position: 'sidebar',
        description: 'Internal flag. Legal pages must be checked by counsel before launch.',
      },
    },
  ],
}

export const NewsletterIssues: CollectionConfig = {
  slug: 'newsletter-issues',
  labels: { singular: 'Newsletter issue', plural: 'Newsletter issues' },
  admin: {
    useAsTitle: 'title',
    group: 'Audience',
    defaultColumns: ['title', 'edition', 'issueDate', '_status'],
    description: 'The web archive of each issue. Sending happens in your email platform.',
  },
  defaultSort: '-issueDate',
  access: {
    read: publishedOrStaff,
    create: isEditorOrAdmin,
    update: isEditorOrAdmin,
    delete: isAdmin,
  },
  versions: { drafts: true },
  hooks: {
    beforeChange: [
      ({ data }) => {
        if (data.slug) data.path = paths.newsletterIssue(data.slug)
        return data
      },
    ],
  },
  fields: [
    { name: 'title', type: 'text', required: true },
    {
      name: 'edition',
      type: 'text',
      required: true,
      admin: { description: 'Must match an edition key in Site settings.' },
    },
    { name: 'issueDate', type: 'date', required: true },
    { name: 'intro', type: 'textarea' },
    {
      name: 'items',
      type: 'array',
      fields: [
        { name: 'article', type: 'relationship', relationTo: 'articles', required: true },
        { name: 'note', label: 'Why it matters', type: 'textarea' },
      ],
    },
    { name: 'body', label: 'Additional notes', type: 'richText', editor: editorialEditor },
    slugField('title'),
    pathField,
  ],
}

export const Subscribers: CollectionConfig = {
  slug: 'subscribers',
  admin: {
    useAsTitle: 'email',
    group: 'Audience',
    defaultColumns: ['email', 'status', 'editions', 'confirmedAt'],
    description:
      'Double opt-in subscription records. Confirmed subscribers sync to the email platform when it is configured.',
  },
  access: {
    read: isAdmin,
    create: () => false, // created only through the signup form (server side)
    update: isAdmin,
    delete: isAdmin,
  },
  fields: [
    { name: 'email', type: 'email', required: true, unique: true, index: true },
    {
      name: 'status',
      type: 'select',
      required: true,
      defaultValue: 'pending',
      options: [
        { label: 'Waiting for confirmation', value: 'pending' },
        { label: 'Confirmed', value: 'confirmed' },
        { label: 'Unsubscribed', value: 'unsubscribed' },
      ],
    },
    {
      name: 'editions',
      type: 'json',
      admin: { description: 'Edition keys the subscriber chose.' },
    },
    {
      name: 'consent',
      type: 'group',
      fields: [
        {
          name: 'newsletterText',
          type: 'textarea',
          admin: { readOnly: true, description: 'The exact wording shown when they signed up.' },
        },
        {
          name: 'partnerOffers',
          label: 'Agreed to occasional partner messages',
          type: 'checkbox',
          defaultValue: false,
        },
        { name: 'partnerOffersText', type: 'textarea', admin: { readOnly: true } },
        { name: 'signedUpAt', type: 'date', admin: { readOnly: true } },
        { name: 'sourcePath', type: 'text', admin: { readOnly: true } },
        { name: 'policyVersion', type: 'text', admin: { readOnly: true } },
      ],
    },
    { name: 'confirmedAt', type: 'date', admin: { readOnly: true } },
    { name: 'unsubscribedAt', type: 'date', admin: { readOnly: true } },
    { name: 'confirmTokenHash', type: 'text', index: true, admin: { hidden: true } },
    { name: 'confirmTokenExpiresAt', type: 'date', admin: { hidden: true } },
    {
      name: 'espSyncedAt',
      label: 'Synced to email platform',
      type: 'date',
      admin: { readOnly: true },
    },
  ],
}

export const Inquiries: CollectionConfig = {
  slug: 'inquiries',
  admin: {
    useAsTitle: 'subject',
    group: 'Audience',
    defaultColumns: ['subject', 'kind', 'status', 'createdAt'],
    description:
      'Newsroom tips, corrections, removals, privacy requests and advertising enquiries from the site forms.',
  },
  access: {
    read: isEditorOrAdmin,
    create: () => false, // created only through site forms (server side)
    update: isEditorOrAdmin,
    delete: isAdmin,
  },
  fields: [
    {
      name: 'kind',
      type: 'select',
      required: true,
      options: [
        { label: 'News tip', value: 'tip' },
        { label: 'Correction request', value: 'correction' },
        { label: 'Removal or legal request', value: 'removal' },
        { label: 'Advertising or partnership', value: 'advertising' },
        { label: 'Contributor pitch', value: 'pitch' },
        { label: 'General', value: 'general' },
        { label: 'Privacy: access or copy', value: 'privacy-access' },
        { label: 'Privacy: delete', value: 'privacy-delete' },
        { label: 'Privacy: correct', value: 'privacy-correct' },
        { label: 'Privacy: do not sell or share', value: 'privacy-optout' },
        { label: 'Privacy: object or restrict', value: 'privacy-object' },
      ],
    },
    { name: 'subject', type: 'text', required: true },
    { name: 'name', type: 'text', required: true },
    { name: 'email', type: 'email', required: true },
    { name: 'organization', type: 'text' },
    { name: 'articleUrl', type: 'text' },
    { name: 'message', type: 'textarea', required: true },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'new',
      options: [
        { label: 'New', value: 'new' },
        { label: 'In progress', value: 'in-progress' },
        { label: 'Resolved', value: 'resolved' },
        { label: 'Declined', value: 'declined' },
      ],
      admin: { position: 'sidebar' },
    },
    {
      name: 'assignedTo',
      type: 'relationship',
      relationTo: 'users',
      admin: { position: 'sidebar' },
    },
    { name: 'resolutionNotes', type: 'textarea', admin: { position: 'sidebar' } },
  ],
}
