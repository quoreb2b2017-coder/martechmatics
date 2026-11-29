import { describe, expect, it } from 'vitest'

import { canPublish, checkTransition, publishProblems } from '@/lib/workflow'

describe('editorial workflow', () => {
  it('only lets editors and admins publish', () => {
    expect(canPublish('admin')).toBe(true)
    expect(canPublish('editor')).toBe(true)
    expect(canPublish('reviewer')).toBe(false)
    expect(canPublish('author')).toBe(false)
    expect(canPublish('contributor')).toBe(false)
    expect(canPublish(null)).toBe(false)
  })

  it('lets writers submit for review but not approve', () => {
    expect(checkTransition('author', 'draft', 'editorial-review').ok).toBe(true)
    expect(checkTransition('contributor', 'editorial-review', 'approved').ok).toBe(false)
  })

  it('lets reviewers move through fact-check and legal review to approval', () => {
    expect(checkTransition('reviewer', 'editorial-review', 'fact-check').ok).toBe(true)
    expect(checkTransition('reviewer', 'fact-check', 'legal-review').ok).toBe(true)
    expect(checkTransition('reviewer', 'legal-review', 'approved').ok).toBe(true)
    expect(checkTransition('reviewer', 'approved', 'published').ok).toBe(false)
  })

  it('does not allow skipping review', () => {
    const result = checkTransition('editor', 'draft', 'published')
    expect(result.ok).toBe(false)
  })

  it('treats an unchanged status as allowed', () => {
    expect(checkTransition('author', 'draft', 'draft').ok).toBe(true)
  })

  it('blocks publishing news without a reviewer or sources', () => {
    const problems = publishProblems('editor', { format: 'news', workflowStatus: 'approved', sources: [] })
    expect(problems.join(' ')).toMatch(/named editor or reviewer/)
    expect(problems.join(' ')).toMatch(/at least one source/)
  })

  it('blocks publishing before approval', () => {
    const problems = publishProblems('editor', { format: 'guide', workflowStatus: 'fact-check' })
    expect(problems).toContain('Move the article to "Approved" before publishing.')
  })

  it('requires methodology for original research', () => {
    const problems = publishProblems('editor', {
      format: 'research',
      workflowStatus: 'approved',
      reviewer: 1,
      isOriginalResearch: true,
      methodologySummary: '  ',
    })
    expect(problems.join(' ')).toMatch(/methodology summary/)
  })

  it('requires a sponsor name on sponsored content', () => {
    const problems = publishProblems('editor', { format: 'guide', workflowStatus: 'approved', sponsorshipStatus: 'sponsored' })
    expect(problems.join(' ')).toMatch(/name the sponsor/)
  })

  it('passes a complete, approved, reviewed piece', () => {
    const problems = publishProblems('editor', {
      format: 'news',
      workflowStatus: 'approved',
      reviewer: 1,
      sources: [{ title: 'Company announcement' }],
      sponsorshipStatus: 'none',
    })
    expect(problems).toEqual([])
  })
})
