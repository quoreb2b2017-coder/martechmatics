import { addDataAndFileToRequest, type Endpoint, type PayloadRequest } from 'payload'

import { hasRole } from '@/access'

import { StudioError } from './claude'
import { runAutopilot, runQueueItem, suggestTopics } from './generate'
import { refreshCover } from './photos'

const handle =
  (run: (req: PayloadRequest, data: Record<string, unknown>) => Promise<unknown>) =>
  async (req: PayloadRequest) => {
    if (!hasRole(req.user, 'admin', 'editor'))
      return Response.json({ message: 'Editors and administrators only.' }, { status: 403 })
    try {
      await addDataAndFileToRequest(req)
      return Response.json(await run(req, (req.data ?? {}) as Record<string, unknown>))
    } catch (error) {
      if (error instanceof StudioError)
        return Response.json({ message: error.message }, { status: 400 })
      req.payload.logger.error({ msg: 'Studio endpoint failed', error: String(error) })
      return Response.json(
        { message: 'Something went wrong. Check the server log.' },
        { status: 500 },
      )
    }
  }

export const studioEndpoints: Endpoint[] = [
  {
    path: '/studio/autopilot',
    method: 'post',
    handler: handle((req) => runAutopilot(req.payload)),
  },
  {
    path: '/studio/run',
    method: 'post',
    handler: handle(async (req, data) => ({
      doc: await runQueueItem(req.payload, String(data.id ?? '')),
    })),
  },
  {
    path: '/studio/cover',
    method: 'post',
    handler: handle(async (req, data) => {
      const media = await refreshCover(req.payload, String(data.id ?? ''))
      return { url: media.url }
    }),
  },
  {
    path: '/studio/ideas',
    method: 'post',
    handler: handle(async (req, data) => ({
      ideas: await suggestTopics(
        req.payload,
        String(data.pillar ?? ''),
        String(data.focus ?? '').slice(0, 500),
      ),
    })),
  },
]
