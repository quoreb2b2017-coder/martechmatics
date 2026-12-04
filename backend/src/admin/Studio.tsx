import type { AdminViewServerProps } from 'payload'
import React from 'react'

import { FORMATS } from '@/lib/constants'
import { STUDIO_FORMATS, STUDIO_TONES } from '@/lib/studio'
import { claudeModel, claudeReady } from '@/server/studio/claude'
import { autopublishOn } from '@/server/studio/generate'
import { imageReady, photoReady } from '@/server/studio/image'

import { StudioClient } from './StudioClient'
import { AdminPage, requireEditor } from './ui'

export const StudioView = async (props: AdminViewServerProps) => {
  const allowed = requireEditor(props, '/admin/studio')
  const { payload } = props.initPageResult.req
  const pillars = allowed
    ? await payload.find({
        collection: 'categories',
        where: { parent: { exists: false } },
        sort: 'order',
        limit: 50,
        depth: 0,
        overrideAccess: true,
      })
    : null
  return (
    <AdminPage
      props={props}
      allowed={allowed}
      title="Generate content"
      intro="Claude drafts the article. Topics you add wait in Approvals for an editor."
    >
      {pillars ? (
        <>
          <p className={claudeReady() ? 'mm-note mm-note--ok' : 'mm-note'}>
            {claudeReady()
              ? `Article writing: on (${claudeModel()}).`
              : 'Article writing: off. Add ANTHROPIC_API_KEY to backend/.env and restart.'}{' '}
            {imageReady()
              ? 'AI cover images: on.'
              : photoReady()
                ? 'Cover images: Unsplash photos.'
                : 'Cover images: house artwork. Add UNSPLASH_ACCESS_KEY or OPENAI_API_KEY for more.'}{' '}
            {process.env.STUDIO_AUTOPILOT === 'true' && process.env.PAYLOAD_JOBS_AUTORUN === 'true'
              ? 'Daily automation: on.'
              : 'Daily automation: off.'}{' '}
            {autopublishOn()
              ? 'With an empty queue it finds a topic and publishes it if the automatic check passes.'
              : 'Automatic publishing: off.'}
          </p>
          <StudioClient
            ready={claudeReady()}
            pillars={pillars.docs.map((p) => ({ value: p.id, label: p.name }))}
            formats={STUDIO_FORMATS.map((f) => ({ value: f, label: FORMATS[f].label }))}
            tones={Object.entries(STUDIO_TONES).map(([value, t]) => ({ value, label: t.label }))}
          />
        </>
      ) : null}
    </AdminPage>
  )
}
