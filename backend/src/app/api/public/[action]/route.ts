import {
  confirmSubscription,
  subscribeToNewsletter,
  submitInquiry,
  unsubscribe,
  type FormState,
} from '@/server/forms'

const actions = {
  subscribe: subscribeToNewsletter,
  confirm: confirmSubscription,
  unsubscribe,
  inquiry: submitInquiry,
} as const

type ActionName = keyof typeof actions

/**
 * Form posts from the public site. The site is a separate app, so it cannot
 * import the CMS. These routes keep tokens, rate limits and email on the API.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ action: string }> },
): Promise<Response> {
  const { action } = await context.params
  const run = actions[action as ActionName]
  if (!run) {
    const missing: FormState = { status: 'error', message: 'That form is not available.' }
    return Response.json(missing, { status: 404 })
  }
  const state = await run({ status: 'idle', message: '' }, await request.formData())
  return Response.json(state)
}
