import config from '@payload-config'
import { draftMode } from 'next/headers'
import { getPayload } from 'payload'
import { cache } from 'react'

export const getPayloadClient = cache(async () => getPayload({ config }))

/**
 * Query options for public pages. Normal visitors get published content with
 * field-level access applied (internal notes are stripped). In preview mode,
 * which only signed-in staff can enter, drafts are returned.
 */
export const getQueryContext = cache(async () => {
  let preview = false
  try {
    preview = (await draftMode()).isEnabled
  } catch {
    // Not inside a request (build-time static params).
  }
  return preview
    ? ({ draft: true, overrideAccess: true } as const)
    : ({ draft: false, overrideAccess: false } as const)
})

export async function isPreview(): Promise<boolean> {
  return (await getQueryContext()).draft
}
