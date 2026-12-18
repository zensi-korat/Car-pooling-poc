'use server'

import { createContactMessage } from './api/contactApi'
import { contactMessageSchema } from './api/contactSchema'
import { firstErrors, readContactForm, type ContactFormState } from './contact'

// Runs on the server when the contact form is submitted. The browser only sees the state it returns.
export async function sendContactMessage(_previous: ContactFormState, formData: FormData): Promise<ContactFormState> {
  const values = readContactForm(formData)
  const parsed = contactMessageSchema.safeParse(values)
  if (!parsed.success) return { status: 'invalid', values, errors: firstErrors(parsed.error) }

  try {
    await createContactMessage(parsed.data)
    return { status: 'sent' }
  } catch (error) {
    return {
      status: 'failed',
      values,
      message: error instanceof Error ? error.message : 'Your message could not be sent. Please try again.',
    }
  }
}
