/**
 * Integration tests for editorial permissions and workflow, run against the
 * database in DATABASE_URI (seed it first). Every record created here is
 * removed afterwards.
 */
import config from '@payload-config'
import { getPayload, type Payload } from 'payload'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

import type { Article, User } from '@/payload-types'

let payload: Payload
const users: Record<string, User> = {}
const created: { collection: 'articles' | 'users'; id: number }[] = []
let pillarId: number
let deskId: number

const lexical = (text: string) => ({
  root: {
    type: 'root',
    version: 1,
    direction: 'ltr' as const,
    format: '' as const,
    indent: 0,
    children: [
      { type: 'paragraph', version: 1, direction: 'ltr', format: '', indent: 0, children: [{ type: 'text', text, version: 1, format: 0, detail: 0, mode: 'normal', style: '' }] },
    ],
  },
})

const draft = (title: string, extra: Partial<Article> = {}) => ({
  title,
  standfirst: 'Test standfirst for integration testing.',
  format: 'analysis' as const,
  primaryCategory: pillarId,
  authors: [deskId],
  body: lexical('Body text for an integration test article.'),
  ...extra,
})

beforeAll(async () => {
  payload = await getPayload({ config })
  const pillar = await payload.find({ collection: 'categories', where: { slug: { equals: 'marketing-technology' } }, limit: 1 })
  const desk = await payload.find({ collection: 'authors', where: { slug: { equals: 'martechmatics-editorial' } }, limit: 1 })
  if (!pillar.docs[0] || !desk.docs[0]) throw new Error('Seed the database before running integration tests (npm run seed).')
  pillarId = pillar.docs[0].id
  deskId = desk.docs[0].id
  for (const role of ['editor', 'reviewer', 'author', 'contributor'] as const) {
    const user = await payload.create({
      collection: 'users',
      data: { email: `it-${role}-${Date.now()}@example.com`, password: `Test-${role}-password-1`, name: `IT ${role}`, role },
    })
    users[role] = user
    created.push({ collection: 'users', id: user.id })
  }
})

afterAll(async () => {
  for (const c of created.reverse()) {
    await payload.delete({ collection: c.collection, id: c.id }).catch(() => undefined)
  }
})

describe('editorial permissions', () => {
  it('lets a contributor draft but not publish', async () => {
    const doc = await payload.create({ collection: 'articles', data: draft('IT contributor draft'), user: users.contributor, overrideAccess: false, draft: true })
    created.push({ collection: 'articles', id: doc.id })
    expect(doc.workflowStatus).toBe('draft')
    expect(doc.path).toBe(`/martech/${doc.slug}`)

    await expect(
      payload.update({ collection: 'articles', id: doc.id, data: { _status: 'published' }, user: users.contributor, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('stops a contributor approving their own work', async () => {
    const doc = await payload.create({ collection: 'articles', data: draft('IT contributor approval'), user: users.contributor, overrideAccess: false, draft: true })
    created.push({ collection: 'articles', id: doc.id })
    await expect(
      payload.update({ collection: 'articles', id: doc.id, data: { workflowStatus: 'approved' }, user: users.contributor, overrideAccess: false, draft: true }),
    ).rejects.toThrow(/cannot move content/)
  })

  it('stops a reviewer from publishing', async () => {
    const doc = await payload.create({ collection: 'articles', data: draft('IT reviewer publish'), user: users.author, overrideAccess: false, draft: true })
    created.push({ collection: 'articles', id: doc.id })
    await payload.update({ collection: 'articles', id: doc.id, data: { workflowStatus: 'editorial-review' }, user: users.author, overrideAccess: false, draft: true })
    await payload.update({ collection: 'articles', id: doc.id, data: { workflowStatus: 'approved' }, user: users.reviewer, overrideAccess: false, draft: true })
    await expect(
      payload.update({ collection: 'articles', id: doc.id, data: { _status: 'published' }, user: users.reviewer, overrideAccess: false }),
    ).rejects.toThrow()
  })

  it('requires approval and a named reviewer before an editor can publish analysis', async () => {
    const doc = await payload.create({ collection: 'articles', data: draft('IT editor publish'), user: users.editor, overrideAccess: false, draft: true })
    created.push({ collection: 'articles', id: doc.id })

    await expect(
      payload.update({ collection: 'articles', id: doc.id, data: { _status: 'published' }, user: users.editor, overrideAccess: false }),
    ).rejects.toThrow(/Approved/)

    await payload.update({ collection: 'articles', id: doc.id, data: { workflowStatus: 'editorial-review' }, user: users.editor, overrideAccess: false, draft: true })
    await payload.update({ collection: 'articles', id: doc.id, data: { workflowStatus: 'approved' }, user: users.editor, overrideAccess: false, draft: true })
    await expect(
      payload.update({ collection: 'articles', id: doc.id, data: { _status: 'published' }, user: users.editor, overrideAccess: false }),
    ).rejects.toThrow(/named editor or reviewer/)

    const live = await payload.update({
      collection: 'articles',
      id: doc.id,
      data: { _status: 'published', reviewer: deskId },
      user: users.editor,
      overrideAccess: false,
    })
    expect(live._status).toBe('published')
    expect(live.workflowStatus).toBe('published')
    expect(live.publishedAt).toBeTruthy()
  })

  it('records substantive updates for readers', async () => {
    const found = await payload.find({ collection: 'articles', where: { title: { equals: 'IT editor publish' } }, limit: 1 })
    const id = found.docs[0].id
    await expect(
      payload.update({ collection: 'articles', id, data: { markSubstantiveUpdate: true, updateNote: '' }, user: users.editor, overrideAccess: false }),
    ).rejects.toThrow(/Update note/)
    const updated = await payload.update({
      collection: 'articles',
      id,
      data: { markSubstantiveUpdate: true, updateNote: 'Adds the vendor response.' },
      user: users.editor,
      overrideAccess: false,
    })
    expect(updated.workflowStatus).toBe('updated')
    expect(updated.lastSubstantiveUpdateAt).toBeTruthy()
    expect(updated.updateLog?.at(-1)?.note).toBe('Adds the vendor response.')
    expect(updated.markSubstantiveUpdate).toBe(false)
  })

  it('hides drafts and internal notes from the public', async () => {
    const doc = await payload.create({
      collection: 'articles',
      data: draft('IT hidden draft', { internalNotes: 'secret source contact' }),
      user: users.editor,
      overrideAccess: false,
      draft: true,
    })
    created.push({ collection: 'articles', id: doc.id })
    const publicDraft = await payload.find({ collection: 'articles', where: { id: { equals: doc.id } }, overrideAccess: false })
    expect(publicDraft.docs).toHaveLength(0)

    const published = await payload.find({ collection: 'articles', where: { title: { equals: 'IT editor publish' } }, overrideAccess: false })
    expect(published.docs[0]).toBeTruthy()
    expect(published.docs[0]).not.toHaveProperty('internalNotes')
    expect(published.docs[0]).not.toHaveProperty('createdBy')
    created.push({ collection: 'articles', id: published.docs[0].id })
  })

  it('keeps subscriber records away from everyone but admins', async () => {
    await expect(payload.find({ collection: 'subscribers', user: users.editor, overrideAccess: false })).rejects.toThrow()
    await expect(payload.find({ collection: 'subscribers', overrideAccess: false })).rejects.toThrow()
  })

  it('stops anyone but admins changing site settings or roles', async () => {
    await expect(
      payload.updateGlobal({ slug: 'site-settings', data: { tagline: 'x' }, user: users.editor, overrideAccess: false }),
    ).rejects.toThrow()
    const self = await payload.update({ collection: 'users', id: users.author.id, data: { role: 'admin' }, user: users.author, overrideAccess: false })
    expect(self.role).toBe('author')
  })
})
