'use client'

import Link from 'next/link'
import React, { useCallback, useEffect, useState, type FormEvent } from 'react'

import { QUEUE_STATUSES } from '@/lib/studio'

import { call } from './call'

type Option = { value: string; label: string }
type Item = {
  id: string
  topic: string
  status: keyof typeof QUEUE_STATUSES
  error?: string | null
  article?: string | null
}
type Idea = { topic: string; keywords: string; why: string }

export function StudioClient({
  ready,
  pillars,
  formats,
  tones,
}: {
  ready: boolean
  pillars: Option[]
  formats: Option[]
  tones: Option[]
}) {
  const [form, setForm] = useState({
    topics: '',
    keywords: '',
    pillar: pillars[0]?.value ?? '',
    format: formats[0].value,
    tone: tones[0].value,
    instructions: '',
    withImage: true,
  })
  const [items, setItems] = useState<Item[]>([])
  const [ideas, setIdeas] = useState<Idea[]>([])
  const [focus, setFocus] = useState('')
  const [busy, setBusy] = useState('')
  const [message, setMessage] = useState('')
  const [ok, setOk] = useState(false)
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }))

  const load = useCallback(async () => {
    try {
      const res = await call<{ docs: Item[] }>('/content-queue?limit=50&depth=0&sort=-createdAt')
      setItems(res.docs)
    } catch (error) {
      setMessage((error as Error).message)
    }
  }, [])

  const working = items.some((i) => i.status === 'processing')
  useEffect(() => {
    const first = setTimeout(() => void load(), 0)
    const timer = working ? setInterval(() => void load(), 5000) : undefined
    return () => {
      clearTimeout(first)
      clearInterval(timer)
    }
  }, [load, working])

  const attempt = async (label: string, action: () => Promise<string>) => {
    setBusy(label)
    setMessage('')
    setOk(false)
    try {
      setMessage(await action())
      setOk(true)
    } catch (error) {
      setMessage((error as Error).message)
    } finally {
      setBusy('')
      await load()
    }
  }

  const add = async (topic: string, keywords: string) => {
    const { topics: _topics, ...rest } = form
    const res = await call<{ doc: Item }>('/content-queue?depth=0', 'POST', {
      ...rest,
      topic,
      keywords,
    })
    return res.doc
  }

  const run = async (id: string) => {
    const done = call('/studio/run', 'POST', { id })
    setTimeout(() => void load(), 1200)
    await done
    return 'Draft ready. Review it in Approvals.'
  }

  const topics = form.topics
    .split('\n')
    .map((t) => t.trim())
    .filter(Boolean)

  const submit = (event: FormEvent) => {
    event.preventDefault()
    const now = (event.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'now'
    void attempt(now ? 'generate' : 'queue', async () => {
      if (!topics.length) throw new Error('Enter a topic.')
      if (now && topics.length > 1)
        throw new Error('Generate one topic at a time, or add them all to the queue.')
      const added: Item[] = []
      for (const topic of topics) added.push(await add(topic, form.keywords))
      set({ topics: '', keywords: '' })
      return now ? run(added[0].id) : `${added.length} added to the queue.`
    })
  }

  return (
    <>
      <div className="mm-grid mm-grid--wide">
        <form className="mm-card mm-form" onSubmit={submit}>
          <h2>New article</h2>
          <label>
            Topics, one per line
            <textarea
              rows={4}
              required
              value={form.topics}
              onChange={(e) => set({ topics: e.target.value })}
            />
          </label>
          <label>
            Keywords, comma separated
            <input
              value={form.keywords}
              maxLength={300}
              onChange={(e) => set({ keywords: e.target.value })}
            />
          </label>
          <div className="mm-row">
            <Select
              label="Section"
              options={pillars}
              value={form.pillar}
              onChange={(pillar) => set({ pillar })}
            />
            <Select
              label="Format"
              options={formats}
              value={form.format}
              onChange={(format) => set({ format })}
            />
            <Select
              label="Tone"
              options={tones}
              value={form.tone}
              onChange={(tone) => set({ tone })}
            />
          </div>
          <label>
            Instructions (optional)
            <textarea
              rows={3}
              maxLength={2000}
              value={form.instructions}
              onChange={(e) => set({ instructions: e.target.value })}
            />
          </label>
          <label className="mm-check">
            <input
              type="checkbox"
              checked={form.withImage}
              onChange={(e) => set({ withImage: e.target.checked })}
            />
            Create a cover image
          </label>
          <div className="mm-actions">
            <button className="mm-btn" value="now" disabled={!ready || !!busy}>
              {busy === 'generate' ? 'Generating, 1 to 3 minutes' : 'Generate now'}
            </button>
            <button className="mm-btn mm-btn--quiet" value="queue" disabled={!!busy}>
              Add to queue
            </button>
          </div>
        </form>

        <section className="mm-card mm-form">
          <h2>Automation</h2>
          <p className="mm-muted">
            Runs the daily job now: drafts the next queued topic or, if the queue is empty, finds a
            topic and publishes it.
          </p>
          <button
            type="button"
            className="mm-btn"
            disabled={!ready || !!busy}
            onClick={() => {
              if (
                !confirm(
                  'Run automation now? It uses API credit and may publish an article without review.',
                )
              )
                return
              void attempt('auto', async () => {
                const res = await call<{ attempted: number; done: number }>(
                  '/studio/autopilot',
                  'POST',
                )
                if (!res.done) throw new Error('Nothing was generated. See the queue below.')
                return `${res.done} finished. See the queue below.`
              })
            }}
          >
            {busy === 'auto' ? 'Working, 3 to 6 minutes' : 'Run automation now'}
          </button>
          <h2>Topic ideas</h2>
          <label>
            Focus (optional)
            <input value={focus} maxLength={500} onChange={(e) => setFocus(e.target.value)} />
          </label>
          <button
            type="button"
            className="mm-btn mm-btn--quiet"
            disabled={!ready || !!busy}
            onClick={() =>
              void attempt('ideas', async () => {
                const res = await call<{ ideas: Idea[] }>('/studio/ideas', 'POST', {
                  pillar: form.pillar,
                  focus,
                })
                setIdeas(res.ideas)
                return `${res.ideas.length} ideas for the chosen section.`
              })
            }
          >
            {busy === 'ideas' ? 'Thinking' : 'Suggest topics'}
          </button>
          <ul className="mm-list">
            {ideas.map((idea) => (
              <li key={idea.topic}>
                <span>
                  <strong>{idea.topic}</strong>
                  <span className="mm-muted">{idea.why}</span>
                </span>
                <button
                  type="button"
                  className="mm-btn mm-btn--quiet"
                  disabled={!!busy}
                  onClick={() =>
                    void attempt('queue', async () => {
                      await add(idea.topic.slice(0, 240), idea.keywords.slice(0, 300))
                      setIdeas((list) => list.filter((i) => i !== idea))
                      return 'Added to the queue.'
                    })
                  }
                >
                  Queue
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <p role="status" className={message ? `mm-note${ok ? ' mm-note--ok' : ''}` : undefined}>
        {message}
      </p>

      <section className="mm-card">
        <h2>Queue</h2>
        <table className="mm-table">
          <thead>
            <tr>
              <th>Topic</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <Link href={`/admin/collections/content-queue/${item.id}`}>{item.topic}</Link>
                  {item.error ? <div className="mm-error">{item.error}</div> : null}
                </td>
                <td>
                  <span className="mm-badge" data-status={item.status}>
                    {QUEUE_STATUSES[item.status]}
                  </span>
                </td>
                <td>
                  {item.article ? (
                    <Link href={`/admin/collections/articles/${item.article}`}>Open draft</Link>
                  ) : item.status === 'queued' || item.status === 'failed' ? (
                    <button
                      type="button"
                      className="mm-btn mm-btn--quiet"
                      disabled={!ready || !!busy}
                      onClick={() => void attempt('generate', () => run(item.id))}
                    >
                      {item.status === 'failed' ? 'Try again' : 'Generate'}
                    </button>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length ? null : <p className="mm-muted">The queue is empty.</p>}
      </section>
    </>
  )
}

function Select({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: Option[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  )
}
