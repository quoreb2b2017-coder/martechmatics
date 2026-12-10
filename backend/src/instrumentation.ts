/**
 * Starts Payload's job timers when the server boots. Without this they start
 * on the first API or admin request, so a restart with no traffic would miss
 * a scheduled article.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs' || process.env.PAYLOAD_JOBS_AUTORUN !== 'true') return
  try {
    const [{ getPayload }, { default: config }] = await Promise.all([
      import('payload'),
      import('./payload.config'),
    ])
    const payload = await getPayload({ config, cron: true })
    payload.logger.info({
      msg: 'Job timers started',
      autopilot: process.env.STUDIO_AUTOPILOT === 'true',
      timeZone: process.env.TZ,
    })
  } catch (error) {
    // Keep the site up; the first API request tries again.
    console.error('Job timers did not start', error)
  }
}
