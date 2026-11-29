import {
  FORMATS,
  REVIEW_REQUIRED_FORMATS,
  type FormatKey,
  type Role,
  type WorkflowStatus,
} from './constants'

/**
 * Editorial workflow rules. Pure functions so they can be unit tested and
 * reused by CMS hooks. The CMS enforces them in Articles.beforeChange.
 */

export const PUBLISHING_ROLES: Role[] = ['admin', 'editor']
export const REVIEW_ROLES: Role[] = ['admin', 'editor', 'reviewer']
export const WRITING_ROLES: Role[] = ['admin', 'editor', 'author', 'contributor']

export function canPublish(role?: Role | null): boolean {
  return !!role && PUBLISHING_ROLES.includes(role)
}

/** Which statuses each role may move a document into. */
const STATUS_RIGHTS: Record<Role, WorkflowStatus[]> = {
  admin: [
    'draft',
    'editorial-review',
    'fact-check',
    'legal-review',
    'approved',
    'scheduled',
    'published',
    'updated',
    'archived',
  ],
  editor: [
    'draft',
    'editorial-review',
    'fact-check',
    'legal-review',
    'approved',
    'scheduled',
    'published',
    'updated',
    'archived',
  ],
  reviewer: ['draft', 'editorial-review', 'fact-check', 'legal-review', 'approved'],
  author: ['draft', 'editorial-review'],
  contributor: ['draft', 'editorial-review'],
}

/** Allowed next states from each state, independent of role. */
const TRANSITIONS: Record<WorkflowStatus, WorkflowStatus[]> = {
  draft: ['editorial-review'],
  'editorial-review': ['draft', 'fact-check', 'legal-review', 'approved'],
  'fact-check': ['editorial-review', 'legal-review', 'approved', 'draft'],
  'legal-review': ['editorial-review', 'fact-check', 'approved', 'draft'],
  approved: ['scheduled', 'published', 'editorial-review'],
  scheduled: ['approved', 'published'],
  published: ['updated', 'archived'],
  updated: ['updated', 'archived'],
  archived: ['published', 'draft'],
}

export type TransitionCheck = { ok: true } | { ok: false; reason: string }

export function checkTransition(
  role: Role | null | undefined,
  from: WorkflowStatus,
  to: WorkflowStatus,
): TransitionCheck {
  if (from === to) return { ok: true }
  if (!role) return { ok: false, reason: 'You need to be signed in to change editorial status.' }
  if (!STATUS_RIGHTS[role].includes(to)) {
    return { ok: false, reason: `Your role cannot move content to "${to}". Ask an editor.` }
  }
  if (!TRANSITIONS[from].includes(to)) {
    return {
      ok: false,
      reason: `Content cannot move from "${from}" to "${to}". Follow the review steps in order.`,
    }
  }
  return { ok: true }
}

export type PublishCandidate = {
  format?: FormatKey | null
  workflowStatus?: WorkflowStatus | null
  reviewer?: unknown
  editor?: unknown
  isOriginalResearch?: boolean | null
  methodologySummary?: string | null
  sponsorshipStatus?: string | null
  sponsorName?: string | null
  hasAffiliateLinks?: boolean | null
  sources?: unknown[] | null
}

/**
 * Checks that must pass before a document can go live. Returns a list of
 * human-readable problems; an empty list means the document can publish.
 */
export function publishProblems(role: Role | null | undefined, doc: PublishCandidate): string[] {
  const problems: string[] = []
  if (!canPublish(role)) problems.push('Only editors and administrators can publish.')

  const status = doc.workflowStatus ?? 'draft'
  if (!['approved', 'scheduled', 'published', 'updated', 'archived'].includes(status)) {
    problems.push('Move the article to "Approved" before publishing.')
  }

  if (doc.format && REVIEW_REQUIRED_FORMATS.includes(doc.format)) {
    if (!doc.reviewer && !doc.editor) {
      problems.push(
        `${FORMATS[doc.format].label} pieces need a named editor or reviewer who checked them before they go live.`,
      )
    }
  }

  if (doc.format === 'research' && doc.isOriginalResearch && !doc.methodologySummary?.trim()) {
    problems.push('Original research needs a methodology summary before it can be published.')
  }

  if (
    doc.format &&
    FORMATS[doc.format].family === 'news' &&
    (!doc.sources || doc.sources.length === 0)
  ) {
    problems.push('News stories need at least one source in "Sources and references".')
  }

  if (doc.sponsorshipStatus && doc.sponsorshipStatus !== 'none' && !doc.sponsorName?.trim()) {
    problems.push('Sponsored and partner content must name the sponsor.')
  }

  return problems
}
