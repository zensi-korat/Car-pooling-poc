import { describe, expect, it } from 'vitest'

import { contactMessageSchema } from '../api/contactSchema'
import { firstErrors, readContactForm } from '../contact'

function errorsOf(values: unknown) {
  const result = contactMessageSchema.safeParse(values)
  return result.success ? {} : firstErrors(result.error)
}

const valid = {
  name: 'Asha',
  email: 'asha@example.com',
  phone: '',
  topic: 'SUPPORT',
  message: 'My booking does not show up.',
}

describe('contactMessageSchema', () => {
  it('a valid message → no errors, empty phone left out, text trimmed', () => {
    expect(contactMessageSchema.parse({ ...valid, name: '  Asha ' })).toEqual({ ...valid, phone: undefined })
  })

  it('an empty form → one message per required field', () => {
    expect(errorsOf({ name: '', email: '', phone: '', topic: '', message: '' })).toEqual({
      name: 'Enter your name',
      email: 'Enter a valid email address',
      topic: 'Choose a topic',
      message: 'Write at least 10 characters',
    })
  })

  it.each(['+919800000000', '9800000000'])('phone "%s" → accepted', (phone) => {
    expect(errorsOf({ ...valid, phone })).toEqual({})
  })

  it('phone with spaces → accepted, spaces removed', () => {
    expect(contactMessageSchema.parse({ ...valid, phone: ' +91 98000 00000 ' }).phone).toBe('+919800000000')
  })

  it.each(['98000', 'call me', '+91-98000-00000'])('phone "%s" → "Enter a phone number like …"', (phone) => {
    expect(errorsOf({ ...valid, phone }).phone).toBe('Enter a phone number like +919800000000')
  })

  it('a message over 2000 characters → "Keep your message under 2000 characters"', () => {
    expect(errorsOf({ ...valid, message: 'a'.repeat(2001) }).message).toBe('Keep your message under 2000 characters')
  })
})

describe('readContactForm', () => {
  it('form data → every field as a string, missing ones as ""', () => {
    const formData = new FormData()
    formData.set('name', 'Asha')
    formData.set('topic', 'DRIVER')
    expect(readContactForm(formData)).toEqual({ name: 'Asha', email: '', phone: '', topic: 'DRIVER', message: '' })
  })
})
