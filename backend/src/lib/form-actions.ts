'use server'

import {
  confirmSubscription as confirmSubscriptionImpl,
  subscribeToNewsletter as subscribeToNewsletterImpl,
  submitInquiry as submitInquiryImpl,
  unsubscribe as unsubscribeImpl,
  type FormState,
} from '@/server/forms'

export type { FormState }

export async function subscribeToNewsletter(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  return subscribeToNewsletterImpl(prev, formData)
}

export async function confirmSubscription(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  return confirmSubscriptionImpl(prev, formData)
}

export async function unsubscribe(prev: FormState, formData: FormData): Promise<FormState> {
  return unsubscribeImpl(prev, formData)
}

export async function submitInquiry(prev: FormState, formData: FormData): Promise<FormState> {
  return submitInquiryImpl(prev, formData)
}
