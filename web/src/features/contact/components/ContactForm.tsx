'use client'

import { CircleAlert, CircleCheck, Loader2, Send } from 'lucide-react'
import Link from 'next/link'
import { useActionState } from 'react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { Textarea } from '@/components/ui/textarea'
import { ROUTES } from '@/constants/routes'

import { sendContactMessage } from '../actions'
import { contactTopicSchema } from '../api/contactSchema'
import { CONTACT_TOPIC_LABELS, type ContactFormState } from '../contact'

const INITIAL_STATE: ContactFormState = { status: 'idle' }

// noValidate: the Server Action checks every field with the Zod schema and sends back the messages to show.
export function ContactForm() {
  const [state, formAction, pending] = useActionState(sendContactMessage, INITIAL_STATE)
  const { values, errors } = state

  if (state.status === 'sent') {
    return (
      <div className="flex flex-col items-start gap-6 rounded-3xl bg-card p-8 ring-1 ring-foreground/10 sm:p-10">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <CircleCheck className="size-6" />
        </span>
        <div className="flex flex-col gap-2">
          <h2 className="text-2xl font-semibold">Thanks, your message is on its way.</h2>
          <p className="text-lg text-muted-foreground">We’ll reply to the email address you gave us.</p>
        </div>
        <Button asChild variant="outline" size="lg">
          <Link href={ROUTES.home}>Back to the home page</Link>
        </Button>
      </div>
    )
  }

  return (
    <form
      action={formAction}
      noValidate
      className="flex flex-col gap-6 rounded-3xl bg-card p-6 ring-1 ring-foreground/10 sm:p-8"
    >
      {state.status === 'failed' && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Message not sent</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <FieldGroup>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors?.name)}>
            <FieldLabel htmlFor="contact-name">Name</FieldLabel>
            <Input
              id="contact-name"
              name="name"
              autoComplete="name"
              defaultValue={values?.name}
              aria-invalid={Boolean(errors?.name)}
            />
            <FieldError>{errors?.name}</FieldError>
          </Field>
          <Field data-invalid={Boolean(errors?.email)}>
            <FieldLabel htmlFor="contact-email">Email</FieldLabel>
            <Input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={values?.email}
              aria-invalid={Boolean(errors?.email)}
            />
            <FieldError>{errors?.email}</FieldError>
          </Field>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={Boolean(errors?.phone)}>
            <FieldLabel htmlFor="contact-phone">Phone (optional)</FieldLabel>
            <Input
              id="contact-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              placeholder="+919800000000"
              defaultValue={values?.phone}
              aria-invalid={Boolean(errors?.phone)}
            />
            <FieldError>{errors?.phone}</FieldError>
          </Field>
          <Field data-invalid={Boolean(errors?.topic)}>
            <FieldLabel htmlFor="contact-topic">Topic</FieldLabel>
            <NativeSelect
              id="contact-topic"
              name="topic"
              defaultValue={values?.topic ?? ''}
              aria-invalid={Boolean(errors?.topic)}
              className="w-full"
            >
              <NativeSelectOption value="" disabled>
                Choose a topic
              </NativeSelectOption>
              {contactTopicSchema.options.map((topic) => (
                <NativeSelectOption key={topic} value={topic}>
                  {CONTACT_TOPIC_LABELS[topic]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
            <FieldError>{errors?.topic}</FieldError>
          </Field>
        </div>
        <Field data-invalid={Boolean(errors?.message)}>
          <FieldLabel htmlFor="contact-message">Message</FieldLabel>
          <Textarea
            id="contact-message"
            name="message"
            rows={6}
            className="min-h-36"
            defaultValue={values?.message}
            aria-invalid={Boolean(errors?.message)}
          />
          <FieldError>{errors?.message}</FieldError>
        </Field>
      </FieldGroup>
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-fit">
        {pending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Send data-icon="inline-start" />}
        Send message
      </Button>
    </form>
  )
}
