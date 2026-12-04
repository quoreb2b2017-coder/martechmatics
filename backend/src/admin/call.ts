/** Calls the Payload API as the signed-in user and surfaces its error text. */
export async function call<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  const json = (await res.json().catch(() => ({}))) as {
    message?: string
    errors?: { message?: string; data?: { errors?: { message?: string; path?: string }[] } }[]
  }
  if (!res.ok) {
    const first = json.errors?.[0]
    const fields = first?.data?.errors?.map((e) => `${e.path}: ${e.message}`).join(' ')
    throw new Error(fields || first?.message || json.message || `Request failed (${res.status}).`)
  }
  return json as T
}
