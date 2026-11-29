'use server'

import { headers } from 'next/headers'

export type FormState = {
  values?: Record<string, string>
  status: 'idle' | 'success' | 'error'
  message: string
  fieldErrors?: Record<string, string>
}

const failed: FormState = {
  status: 'error',
  message: 'The form could not be sent. Please try again in a minute.',
}

function api(): string {
  return (process.env.PAYLOAD_API_URL || 'http://localhost:3000').replace(/\/$/, '')
}

async function postForm(path: string, formData: FormData): Promise<FormState> {
  const incoming = await headers()
  const forwarded = incoming.get('x-forwarded-for') || incoming.get('x-real-ip') || 'local'
  try {
    const res = await fetch(`${api()}${path}`, {
      method: 'POST',
      body: formData,
      headers: { 'x-forwarded-for': forwarded },
      cache: 'no-store',
    })
    const body = (await res.json()) as FormState
    if (!body || typeof body.message !== 'string' || !body.status) return failed
    return body
  } catch {
    return failed
  }
}

export async function subscribeToNewsletter(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  return postForm('/api/public/subscribe', formData)
}

export async function confirmSubscription(
  _prev: FormState,
  formData: FormData,
): Promise<FormState> {
  return postForm('/api/public/confirm', formData)
}

export async function unsubscribe(_prev: FormState, formData: FormData): Promise<FormState> {
  return postForm('/api/public/unsubscribe', formData)
}

export async function submitInquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  return postForm('/api/public/inquiry', formData)
}
