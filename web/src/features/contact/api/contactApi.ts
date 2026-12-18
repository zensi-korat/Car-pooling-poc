import { contactCreatedSchema, type ContactCreated, type ContactMessage } from './contactSchema'

// POST /api/public/contact → the new message's id. 400 invalid field (`message` says which), 429 too many messages
// from this IP. Not built on the backend yet: until then nothing is sent and a made-up id comes back.
export async function createContactMessage(body: ContactMessage): Promise<ContactCreated> {
  return contactCreatedSchema.parse({ id: `mock-${body.topic.toLowerCase()}-${Date.now()}` })
}
