import type { Access, FieldAccess, PayloadRequest, Where } from 'payload'

import type { Role } from '@/lib/constants'

type MaybeUser = { id?: number | string; role?: Role | null } | null | undefined

export function roleOf(user: MaybeUser): Role | null {
  return (user?.role as Role | undefined) ?? null
}

export function hasRole(user: MaybeUser, ...roles: Role[]): boolean {
  const role = roleOf(user)
  return !!role && roles.includes(role)
}

/* Collection-level access ------------------------------------------- */

export const anyone: Access = () => true

export const isStaff: Access = ({ req }) => !!req.user

export const isAdmin: Access = ({ req }) => hasRole(req.user, 'admin')

export const isEditorOrAdmin: Access = ({ req }) => hasRole(req.user, 'admin', 'editor')

/** Signed-in staff see drafts; the public only sees published documents. */
export const publishedOrStaff: Access = ({ req }) => {
  if (req.user) return true
  return { _status: { equals: 'published' } } as Where
}

/**
 * Editorial update rights:
 * - admins and editors can edit anything
 * - reviewers can edit anything that is in a review state (for fact-check notes and status)
 * - authors and contributors can edit only documents they created, and only before publication
 */
export const canEditEditorial: Access = ({ req }) => {
  const user = req.user
  if (!user) return false
  if (hasRole(user, 'admin', 'editor')) return true
  if (hasRole(user, 'reviewer')) {
    return {
      workflowStatus: { in: ['editorial-review', 'fact-check', 'legal-review', 'approved'] },
    } as Where
  }
  return {
    and: [{ createdBy: { equals: user.id } }, { _status: { not_equals: 'published' } }],
  } as Where
}

/* Field-level access ------------------------------------------------- */

export const fieldEditorOrAdmin: FieldAccess = ({ req }) => hasRole(req.user, 'admin', 'editor')

export const fieldAdminOnly: FieldAccess = ({ req }) => hasRole(req.user, 'admin')

export const fieldStaff: FieldAccess = ({ req }) => !!req.user

export function isSeedRequest(req: PayloadRequest): boolean {
  return req.context?.seed === true
}

/**
 * For collections without an editorial status field (vendors, products,
 * comparisons, glossary): editors edit anything, reviewers edit unpublished
 * documents, writers edit their own unpublished documents.
 */
export const canEditOwnDrafts: Access = ({ req }) => {
  const user = req.user
  if (!user) return false
  if (hasRole(user, 'admin', 'editor')) return true
  if (hasRole(user, 'reviewer')) return { _status: { not_equals: 'published' } } as Where
  return {
    and: [{ createdBy: { equals: user.id } }, { _status: { not_equals: 'published' } }],
  } as Where
}
