import Anthropic from '@anthropic-ai/sdk'

/** A failure safe to show to an editor. */
export class StudioError extends Error {}

export const claudeModel = () => process.env.ANTHROPIC_MODEL?.trim() || 'claude-opus-5-5'
export const claudeReady = () => !!process.env.ANTHROPIC_API_KEY?.trim()

/** Models that can hand a safety refusal to another model on Anthropic's side. */
const supportsFallback = (model: string) =>
  ['claude-opus-5-5', 'claude-opus-5', 'claude-sonnet-5-5'].includes(model) ||
  /^claude-fable-5-[12]$/.test(model)

export type ClaudeResult<T> = { data: T; model: string; input: number; output: number }

/** Turns an SDK failure into one an editor can act on. */
function explain(error: unknown): unknown {
  if (error instanceof StudioError) return error
  if (error instanceof Anthropic.AuthenticationError)
    return new StudioError('Anthropic rejected the API key. Check ANTHROPIC_API_KEY.')
  if (error instanceof Anthropic.NotFoundError)
    return new StudioError(`The model "${claudeModel()}" is not available to this API key.`)
  if (error instanceof Anthropic.RateLimitError)
    return new StudioError('Anthropic rate limit reached. Try again in a minute.')
  if (error instanceof Anthropic.APIConnectionError)
    return new StudioError('Could not reach Anthropic. Check the network connection.')
  if (error instanceof Anthropic.APIError)
    return new StudioError(`Anthropic error ${error.status ?? ''}: ${error.message}`)
  if (error instanceof SyntaxError)
    return new StudioError('Claude returned an unreadable reply. Try again.')
  return error
}

/** One structured request to Claude. The API keeps the reply to the schema. */
export async function askClaude<T>(args: {
  system: string
  prompt: string
  /** JPEGs, base64, shown after the prompt and numbered from 0. */
  images?: string[]
  schema: Record<string, unknown>
  effort: 'low' | 'medium' | 'high'
}): Promise<ClaudeResult<T>> {
  if (!claudeReady())
    throw new StudioError('ANTHROPIC_API_KEY is not set in backend/.env, so AI drafting is off.')
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY!.trim() })
  const model = claudeModel()
  try {
    const message = await client.beta.messages
      .stream({
        model,
        max_tokens: 32000,
        system: args.system,
        messages: [
          {
            role: 'user',
            content: [
              { type: 'text' as const, text: args.prompt },
              ...(args.images ?? []).flatMap((data, i) => [
                { type: 'text' as const, text: `Photo ${i}` },
                {
                  type: 'image' as const,
                  source: { type: 'base64' as const, media_type: 'image/jpeg' as const, data },
                },
              ]),
            ],
          },
        ],
        output_config: {
          effort: args.effort,
          format: { type: 'json_schema', schema: args.schema },
        },
        ...(supportsFallback(model)
          ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' as const }
          : {}),
      })
      .finalMessage()
    if (message.stop_reason === 'refusal')
      throw new StudioError('Claude declined this topic. Reword it and try again.')
    if (message.stop_reason === 'max_tokens')
      throw new StudioError('The draft was cut off before it finished. Try a narrower topic.')
    const text = message.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('')
    return {
      data: JSON.parse(text) as T,
      model: message.model,
      input: message.usage.input_tokens,
      output: message.usage.output_tokens,
    }
  } catch (error) {
    throw explain(error)
  }
}

export type WebSource = { title: string; url: string }

/** Free-form research with Anthropic's web search. Sources are only pages the search returned. */
export async function searchWeb(args: {
  system: string
  prompt: string
}): Promise<{ notes: string; sources: WebSource[] }> {
  if (!claudeReady())
    throw new StudioError('ANTHROPIC_API_KEY is not set in backend/.env, so research is off.')
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY!.trim() })
  const messages: Anthropic.MessageParam[] = [{ role: 'user', content: args.prompt }]
  const sources = new Map<string, WebSource>()
  let notes = ''
  let container: string | undefined
  try {
    for (let turn = 0; turn < 5; turn++) {
      const message = await client.messages
        .stream({
          model: claudeModel(),
          max_tokens: 16000,
          system: args.system,
          messages,
          ...(container ? { container } : {}),
          tools: [{ type: 'web_search_20260209', name: 'web_search', max_uses: 6 }],
        })
        .finalMessage()
      for (const block of message.content) {
        if (block.type === 'text') notes += block.text
        if (block.type === 'web_search_tool_result' && Array.isArray(block.content))
          for (const r of block.content)
            if (/^https?:\/\//.test(r.url)) sources.set(r.url, { title: r.title, url: r.url })
      }
      if (message.stop_reason === 'refusal')
        throw new StudioError('Claude declined this research request.')
      if (message.stop_reason !== 'pause_turn')
        return { notes, sources: [...sources.values()].slice(0, 40) }
      container = message.container?.id
      messages.push({ role: 'assistant', content: message.content })
    }
    throw new StudioError('Web research took too long. Try again.')
  } catch (error) {
    throw explain(error)
  }
}
