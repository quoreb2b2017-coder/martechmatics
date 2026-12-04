'use client'

import Link from 'next/link'
import { useActionState, useId } from 'react'

import {
  confirmSubscription,
  subscribeToNewsletter,
  submitInquiry,
  unsubscribe,
  type FormState,
} from '@/lib/form-actions'

const initial: FormState = { status: 'idle', message: '' }

export type EditionOption = {
  key: string
  name: string
  frequency: string
  description: string
  defaultSelected?: boolean | null
}

function Status({ state }: { state: FormState }) {
  return (
    <p className="form-status" role="status" aria-live="polite" data-state={state.status}>
      {state.message}
    </p>
  )
}

function Honeypot() {
  return (
    <div className="honeypot" aria-hidden="true">
      <label>
        Leave this field empty
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  )
}

/**
 * Newsletter signup. Nothing is pre-ticked except an edition the editors mark
 * as the default, and the optional partner box is always unticked.
 */
export function NewsletterForm({
  editions,
  partnerOffersEnabled,
  source,
  compact = false,
}: {
  editions: EditionOption[]
  partnerOffersEnabled?: boolean | null
  source?: string
  compact?: boolean
}) {
  const [state, action, pending] = useActionState(subscribeToNewsletter, initial)
  const id = useId()
  if (editions.length === 0) return null
  const single = editions.length === 1

  if (state.status === 'success') {
    return (
      <div className="newsletter-form">
        <Status state={state} />
      </div>
    )
  }

  return (
    <form action={action} className="newsletter-form" noValidate>
      <Honeypot />
      <input type="hidden" name="source" value={source ?? ''} />
      {single ? <input type="hidden" name="edition" value={editions[0].key} /> : null}
      {!single && !compact ? (
        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend>Choose your newsletters</legend>
          {editions.map((edition) => (
            <label key={edition.key} className="check">
              <input
                type="checkbox"
                name="edition"
                value={edition.key}
                defaultChecked={!!edition.defaultSelected}
              />
              <span>
                <strong>{edition.name}</strong>, {edition.frequency.toLowerCase()}.{' '}
                {edition.description}
              </span>
            </label>
          ))}
          {state.fieldErrors?.edition ? (
            <p className="form-status" data-state="error">
              {state.fieldErrors.edition}
            </p>
          ) : null}
        </fieldset>
      ) : null}
      {!single && compact
        ? editions
            .filter((e) => e.defaultSelected)
            .map((e) => <input key={e.key} type="hidden" name="edition" value={e.key} />)
        : null}
      <div className="field">
        <label htmlFor={`${id}-email`}>Work email</label>
        <div className="newsletter-form__row">
          <input
            id={`${id}-email`}
            className="input"
            type="email"
            name="email"
            required
            autoComplete="email"
            inputMode="email"
            defaultValue={state.values?.email}
            aria-invalid={state.fieldErrors?.email ? true : undefined}
            aria-describedby={`${id}-help`}
          />
          <button type="submit" className="btn btn--subscribe" disabled={pending}>
            {pending ? 'Subscribing…' : 'Subscribe now'}
          </button>
        </div>
        <p id={`${id}-help`} className="hint">
          We send a confirmation email first. Unsubscribe from any issue. Read our{' '}
          <Link href="/privacy-policy">privacy policy</Link>.
        </p>
      </div>
      {partnerOffersEnabled && !compact ? (
        <label className="check">
          <input type="checkbox" name="partnerOffers" />
          <span>
            Optional: also send me occasional messages about MartechMatics events and offers from
            partners.
          </span>
        </label>
      ) : null}
      {state.status === 'error' ? <Status state={state} /> : null}
    </form>
  )
}

export function ConfirmForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(confirmSubscription, initial)
  if (state.status === 'success') return <Status state={state} />
  return (
    <form action={action} className="newsletter-form">
      <input type="hidden" name="token" value={token} />
      <div>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? 'Confirming…' : 'Confirm subscription'}
        </button>
      </div>
      {state.status === 'error' ? <Status state={state} /> : null}
    </form>
  )
}

export function UnsubscribeForm({ s, t }: { s: string; t: string }) {
  const [state, action, pending] = useActionState(unsubscribe, initial)
  if (state.status === 'success') return <Status state={state} />
  return (
    <form action={action} className="newsletter-form">
      <input type="hidden" name="s" value={s} />
      <input type="hidden" name="t" value={t} />
      <div>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? 'Unsubscribing…' : 'Unsubscribe'}
        </button>
      </div>
      {state.status === 'error' ? <Status state={state} /> : null}
    </form>
  )
}

const KIND_OPTIONS = {
  contact: [
    { value: 'tip', label: 'A news tip' },
    { value: 'correction', label: 'A correction to something we published' },
    { value: 'removal', label: 'A removal or legal request' },
    { value: 'pitch', label: 'A contributor pitch' },
    { value: 'general', label: 'Something else' },
  ],
  advertise: [{ value: 'advertising', label: 'Advertising or partnership' }],
  privacy: [
    { value: 'privacy-access', label: 'See or get a copy of my data' },
    { value: 'privacy-delete', label: 'Delete my data' },
    { value: 'privacy-correct', label: 'Correct my data' },
    { value: 'privacy-optout', label: 'Do not sell or share my data' },
    { value: 'privacy-object', label: 'Object to or restrict a use of my data' },
  ],
}

const MESSAGE_LABEL = {
  contact: 'Message',
  advertise: 'What would you like to discuss?',
  privacy: 'Anything that helps us find your data (optional)',
}

export function InquiryForm({ variant = 'contact' }: { variant?: keyof typeof KIND_OPTIONS }) {
  const [state, action, pending] = useActionState(submitInquiry, initial)
  const id = useId()
  const options = KIND_OPTIONS[variant]
  const err = state.fieldErrors ?? {}
  const v = state.values ?? {}

  if (state.status === 'success') {
    return (
      <div className="aside-box">
        <Status state={state} />
      </div>
    )
  }

  return (
    <form action={action} className="newsletter-form" noValidate>
      <Honeypot />
      {options.length > 1 ? (
        <div className="field">
          <label htmlFor={`${id}-kind`}>
            {variant === 'privacy' ? 'What would you like us to do?' : 'What is this about?'}
          </label>
          <select
            id={`${id}-kind`}
            key={v.kind || 'initial'}
            name="kind"
            className="select"
            defaultValue={v.kind || options[0].value}
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <input type="hidden" name="kind" value={options[0].value} />
      )}
      <div className="grid grid--2" style={{ gap: '1rem' }}>
        <div className="field">
          <label htmlFor={`${id}-name`}>Your name</label>
          <input
            id={`${id}-name`}
            name="name"
            defaultValue={v.name}
            className="input"
            autoComplete="name"
            required
            aria-invalid={err.name ? true : undefined}
          />
          {err.name ? (
            <p className="form-status" data-state="error">
              {err.name}
            </p>
          ) : null}
        </div>
        <div className="field">
          <label htmlFor={`${id}-email`}>Email</label>
          <input
            id={`${id}-email`}
            name="email"
            defaultValue={v.email}
            type="email"
            className="input"
            autoComplete="email"
            required
            aria-invalid={err.email ? true : undefined}
          />
          {err.email ? (
            <p className="form-status" data-state="error">
              {err.email}
            </p>
          ) : null}
        </div>
      </div>
      {variant === 'privacy' ? null : (
        <div className="field">
          <label htmlFor={`${id}-org`}>
            Organization {variant === 'contact' ? '(optional)' : ''}
          </label>
          <input
            id={`${id}-org`}
            name="organization"
            className="input"
            autoComplete="organization"
            defaultValue={v.organization}
          />
        </div>
      )}
      {variant === 'contact' ? (
        <div className="field">
          <label htmlFor={`${id}-url`}>
            Link to the page this is about (needed for corrections and removals)
          </label>
          <input
            id={`${id}-url`}
            name="articleUrl"
            defaultValue={v.articleUrl}
            type="url"
            className="input"
            inputMode="url"
            aria-invalid={err.articleUrl ? true : undefined}
          />
          {err.articleUrl ? (
            <p className="form-status" data-state="error">
              {err.articleUrl}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="field">
        <label htmlFor={`${id}-message`}>{MESSAGE_LABEL[variant]}</label>
        <textarea
          id={`${id}-message`}
          name="message"
          defaultValue={v.message}
          className="textarea"
          required={variant !== 'privacy'}
          aria-invalid={err.message ? true : undefined}
        />
        {err.message ? (
          <p className="form-status" data-state="error">
            {err.message}
          </p>
        ) : null}
        <p className="hint">
          {variant === 'privacy'
            ? 'Use the email address we would hold for you. Do not send identity documents here.'
            : 'Do not send confidential documents through this form. Ask for a secure channel instead.'}
        </p>
      </div>
      <div>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? 'Sending…' : variant === 'privacy' ? 'Send request' : 'Send message'}
        </button>
      </div>
      {state.status === 'error' ? <Status state={state} /> : null}
    </form>
  )
}
