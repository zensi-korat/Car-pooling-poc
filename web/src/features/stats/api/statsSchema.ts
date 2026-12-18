import { z } from 'zod'

export const statsSchema = z.object({
  riders: z.number(),
  drivers: z.number(),
  ridesCompleted: z.number(),
  seatsBooked: z.number(),
  // The backend may leave this out if it's hard to compute.
  kmShared: z.number().optional(),
})

export type Stats = z.infer<typeof statsSchema>
