import { z } from 'zod'

export const rideStatusSchema = z.enum(['SCHEDULED', 'COMPLETED', 'CANCELLED'])
export type RideStatus = z.infer<typeof rideStatusSchema>

// Checked against a real response: the plate field is `plate`, not the Vehicle schema's `plateNumber`.
export const rideVehicleSchema = z.object({
  make: z.string(),
  model: z.string(),
  colour: z.string(),
  plate: z.string(),
})
export type RideVehicle = z.infer<typeof rideVehicleSchema>

// One stop on the route. Editing a ride gives every stop a new id.
export const rideStopSchema = z.object({
  id: z.string(),
  position: z.number(), // 0 = origin, the highest = destination
  label: z.string(),
  lat: z.number(),
  lng: z.number(),
})
export type RideStop = z.infer<typeof rideStopSchema>

// The per-seat price between two stops (fromPosition < toPosition).
export const ridePriceSchema = z.object({
  fromPosition: z.number(),
  toPosition: z.number(),
  price: z.string(), // decimal as text, e.g. "350"
})
export type RidePrice = z.infer<typeof ridePriceSchema>

// The Ride schema
export const rideSchema = z.object({
  id: z.string(),
  driverId: z.string(),
  originLabel: z.string(),
  originLat: z.number(),
  originLng: z.number(),
  destLabel: z.string(),
  destLat: z.number(),
  destLng: z.number(),
  departureTime: z.string(), // ISO date-time, e.g. "2026-11-12T04:00:00.000Z"
  totalSeats: z.number(),
  seatsAvailable: z.number(), // free seats on the fullest stretch
  estimatedCost: z.string(), // per-seat price of the whole trip, decimal as text, e.g. "1200.00", never a float
  status: rideStatusSchema,
  // Only /api/rides/mine and the admin list send it; cancel, complete and search leave it out.
  vehicle: rideVehicleSchema.nullish(),
  // In driving order, origin and destination included. /api/rides/mine and search send it; the admin list does not.
  stops: z.array(rideStopSchema).optional(),
  // One price per stop pair. Only /api/rides/mine sends it.
  prices: z.array(ridePriceSchema).optional(),
})
export type Ride = z.infer<typeof rideSchema>
