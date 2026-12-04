import type { CollectionConfig } from 'payload'

import { fieldAdminOnly, hasRole } from '@/access'
import { ROLES } from '@/lib/constants'

/**
 * CMS accounts. These are logins, not public bylines: public bylines live in
 * Authors so a desk byline or an outside contributor never needs an account.
 */
export const Users: CollectionConfig = {
  slug: 'users',
  admin: {
    useAsTitle: 'email',
    defaultColumns: ['name', 'email', 'role'],
    group: 'Administration',
  },
  auth: {
    // Two hours; Payload offers to renew it while someone is working.
    tokenExpiration: 60 * 60 * 2,
    maxLoginAttempts: 5,
    lockTime: 15 * 60 * 1000,
    cookies: { sameSite: 'Lax', secure: process.env.NODE_ENV === 'production' },
  },
  access: {
    admin: ({ req }) => !!req.user,
    create: ({ req }) => hasRole(req.user, 'admin'),
    read: ({ req }) => {
      if (!req.user) return false
      if (hasRole(req.user, 'admin', 'editor')) return true
      return { id: { equals: req.user.id } }
    },
    update: ({ req }) => {
      if (!req.user) return false
      if (hasRole(req.user, 'admin')) return true
      return { id: { equals: req.user.id } }
    },
    delete: ({ req }) => hasRole(req.user, 'admin'),
  },
  fields: [
    { name: 'name', type: 'text', required: true },
    {
      name: 'role',
      type: 'select',
      required: true,
      defaultValue: 'contributor',
      saveToJWT: true,
      options: Object.entries(ROLES).map(([value, label]) => ({ value, label })),
      access: {
        create: fieldAdminOnly,
        update: fieldAdminOnly,
      },
      admin: {
        description:
          'Admins manage users and site settings. Editors publish. Reviewers fact-check and approve. Authors and contributors write drafts.',
      },
    },
    {
      name: 'authorProfile',
      label: 'Public byline',
      type: 'relationship',
      relationTo: 'authors',
      admin: {
        description: 'Link this account to the public author profile it writes as, if any.',
      },
    },
  ],
}
