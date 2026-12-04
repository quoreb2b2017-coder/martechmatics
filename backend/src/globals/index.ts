import type { GlobalConfig } from 'payload'

import { anyone, hasRole } from '@/access'
import { sourceUrlField } from '@/fields/common'
import { revalidateEverything } from '@/hooks/revalidate'

/**
 * Homepage curation. Every slot falls back to the latest real published
 * content when left empty, so the homepage never shows invented stories.
 */
export const Homepage: GlobalConfig = {
  slug: 'homepage',
  label: 'Homepage curation',
  admin: {
    group: 'Site',
    description:
      'Choose and order the stories on the homepage. Empty slots fill with the latest published pieces.',
  },
  access: {
    read: anyone,
    update: ({ req }) => hasRole(req.user, 'admin', 'editor'),
  },
  hooks: { afterChange: [revalidateEverything] },
  fields: [
    {
      name: 'leadStories',
      label: 'Lead stories',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
      maxRows: 3,
      admin: { description: 'The first is the hero. The next two sit beside it. Drag to reorder.' },
    },
    {
      name: 'editorsPicks',
      label: 'Editor’s picks',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
      maxRows: 4,
      admin: { description: 'Important analysis, guides and commentary worth surfacing.' },
    },
    {
      name: 'analysis',
      label: 'Marketing technology analysis',
      type: 'relationship',
      relationTo: 'articles',
      hasMany: true,
      maxRows: 4,
      admin: {
        description:
          'Deeper pieces on stack strategy, automation, data and intent, operations and revenue technology.',
      },
    },
    {
      name: 'software',
      label: 'Software and vendor intelligence',
      type: 'relationship',
      relationTo: ['comparisons', 'articles', 'vendors', 'products'],
      hasMany: true,
      maxRows: 4,
    },
    {
      name: 'research',
      label: 'Research and guides',
      type: 'relationship',
      relationTo: ['articles', 'glossary-terms'],
      hasMany: true,
      maxRows: 4,
    },
  ],
}

/**
 * Site-wide settings. Administrators only: these change legal wording, global
 * SEO and what every page links to.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: 'Site settings',
  admin: { group: 'Administration' },
  access: {
    read: anyone,
    update: ({ req }) => hasRole(req.user, 'admin'),
  },
  hooks: { afterChange: [revalidateEverything] },
  fields: [
    {
      type: 'tabs',
      tabs: [
        {
          label: 'Identity',
          fields: [
            {
              name: 'tagline',
              type: 'text',
              defaultValue: 'The Intelligence Behind Modern Marketing.',
            },
            {
              name: 'description',
              type: 'textarea',
              defaultValue:
                'Reporting, analysis and practical guides on marketing technology, demand generation, revenue operations, data and AI for B2B marketing teams.',
            },
            { name: 'defaultSocialImage', type: 'upload', relationTo: 'media' },
            {
              name: 'pageImages',
              label: 'Page header photos',
              type: 'group',
              fields: [
                { name: 'news', type: 'upload', relationTo: 'media' },
                { name: 'resources', type: 'upload', relationTo: 'media' },
                { name: 'software', type: 'upload', relationTo: 'media' },
                { name: 'topics', type: 'upload', relationTo: 'media' },
                { name: 'glossary', type: 'upload', relationTo: 'media' },
                { name: 'newsletter', type: 'upload', relationTo: 'media' },
                { name: 'authors', type: 'upload', relationTo: 'media' },
                { name: 'search', type: 'upload', relationTo: 'media' },
              ],
            },
            {
              name: 'social',
              label: 'Social profiles',
              type: 'array',
              admin: { description: 'Only add profiles that exist and are maintained.' },
              fields: [
                {
                  name: 'network',
                  type: 'select',
                  required: true,
                  options: ['LinkedIn', 'X', 'YouTube', 'Threads', 'Bluesky', 'Mastodon'].map(
                    (n) => ({ label: n, value: n.toLowerCase() }),
                  ),
                },
                { ...sourceUrlField('url', 'Profile URL'), required: true } as never,
              ],
            },
          ],
        },
        {
          label: 'Publisher and contacts',
          fields: [
            {
              name: 'publisherLegalName',
              type: 'text',
              admin: {
                description:
                  'The legal entity that publishes the site. Shown in the footer and legal pages.',
              },
            },
            { name: 'publisherAddress', type: 'textarea' },
            { name: 'newsroomEmail', type: 'email' },
            { name: 'correctionsEmail', type: 'email' },
            { name: 'advertisingEmail', type: 'email' },
            { name: 'privacyEmail', type: 'email' },
          ],
        },
        {
          label: 'Newsletters',
          fields: [
            {
              name: 'newsletters',
              type: 'array',
              minRows: 1,
              admin: {
                description:
                  'Describe each newsletter truthfully: what it contains and how often it is sent.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'key',
                      type: 'text',
                      required: true,
                      admin: { description: 'Short id, e.g. "briefing".' },
                    },
                    { name: 'name', type: 'text', required: true },
                    {
                      name: 'frequency',
                      type: 'text',
                      required: true,
                      admin: { description: 'e.g. "Every Tuesday".' },
                    },
                  ],
                },
                { name: 'description', type: 'textarea', required: true },
                { name: 'defaultSelected', type: 'checkbox', defaultValue: false },
                { name: 'espListId', label: 'Email platform list ID', type: 'text' },
              ],
            },
            {
              name: 'partnerOffersEnabled',
              label: 'Offer an optional partner-messages checkbox',
              type: 'checkbox',
              defaultValue: false,
            },
            {
              name: 'consentPolicyVersion',
              type: 'text',
              defaultValue: '1',
              admin: {
                description:
                  'Bump when the privacy policy or signup wording changes. Stored with each signup.',
              },
            },
          ],
        },
        {
          label: 'Publications family',
          fields: [
            {
              name: 'publications',
              label: 'Explore our publications',
              type: 'array',
              admin: {
                description:
                  'Related Matics publications shown discreetly in the footer. Only entries marked verified appear. Confirm the domain resolves and is owned before ticking.',
              },
              fields: [
                {
                  type: 'row',
                  fields: [
                    { name: 'name', type: 'text', required: true },
                    { ...sourceUrlField('url', 'URL'), required: true } as never,
                  ],
                },
                {
                  name: 'focus',
                  type: 'text',
                  required: true,
                  admin: { description: 'One line on the subject area.' },
                },
                { name: 'verified', type: 'checkbox', defaultValue: false },
              ],
            },
          ],
        },
        {
          label: 'Advertising and analytics',
          fields: [
            {
              name: 'adsEnabled',
              type: 'checkbox',
              defaultValue: false,
              admin: {
                description:
                  'Turns on the labeled ad slots. Ads only load after a reader accepts advertising cookies.',
              },
            },
            {
              name: 'adProviderScript',
              type: 'text',
              admin: {
                condition: (data) => !!data?.adsEnabled,
                description:
                  'Ad server script URL. Must also be allowed in the content security policy.',
              },
            },
            {
              name: 'analytics',
              type: 'group',
              fields: [
                {
                  name: 'provider',
                  type: 'select',
                  defaultValue: 'none',
                  options: [
                    { label: 'None', value: 'none' },
                    { label: 'Plausible (cookieless)', value: 'plausible' },
                    { label: 'Google Analytics 4 (consent required)', value: 'ga4' },
                  ],
                },
                {
                  name: 'siteId',
                  type: 'text',
                  admin: { description: 'Plausible domain or GA4 measurement ID.' },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
}
