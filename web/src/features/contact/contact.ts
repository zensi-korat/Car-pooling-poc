import { z } from 'zod'

import type { ContactTopic } from './api/contactSchema'

export const CONTACT_TOPIC_LABELS: Record<ContactTopic, string> = {
  SUPPORT: 'Help with a ride or booking',
  DRIVER: 'Driving with Pool',
  PARTNERSHIP: 'Partnerships',
  OTHER: 'Something else',
}

export const CONTACT_FIELDS = ['name', 'email', 'phone', 'topic', 'message'] as const

export type ContactField = (typeof CONTACT_FIELDS)[number]
export type ContactValues = Record<ContactField, string>

// What the Server Action hands back to the form after each submit.
export type ContactFormState = Readonly<{
  status: 'idle' | 'invalid' | 'failed' | 'sent'
  values?: ContactValues
  errors?: Partial<Record<ContactField, string>>
  message?: string
}>

// The submitted form as plain strings (a field that wasn't sent becomes '').
export function readContactForm(formData: FormData): ContactValues {
  const value = (field: ContactField) => {
    const entry = formData.get(field)
    return typeof entry === 'string' ? entry : ''
  }
  return {
    name: value('name'),
    email: value('email'),
    phone: value('phone'),
    topic: value('topic'),
    message: value('message'),
  }
}

// A failed parse → the first message for each field, the text shown under it.
export function firstErrors(error: z.ZodError): Partial<Record<ContactField, string>> {
  const fields: Record<string, string[] | undefined> = z.flattenError(error).fieldErrors
  return Object.fromEntries(
    Object.entries(fields)
      .filter(([field]) => CONTACT_FIELDS.some((known) => known === field))
      .map(([field, messages]) => [field, messages?.[0]]),
  )
}
