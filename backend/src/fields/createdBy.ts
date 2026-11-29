import type { CollectionBeforeChangeHook, Field } from 'payload'

import { fieldStaff } from '@/access'

export const createdByField: Field = {
  name: 'createdBy',
  type: 'relationship',
  relationTo: 'users',
  access: { read: fieldStaff, update: () => false },
  admin: { position: 'sidebar', readOnly: true },
}

export const setCreatedBy: CollectionBeforeChangeHook = ({ data, req, operation }) => {
  if (operation === 'create' && req.user && !data.createdBy) data.createdBy = req.user.id
  return data
}
