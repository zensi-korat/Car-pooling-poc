import { revalidateLogic, useForm, useSelector } from '@tanstack/react-form'
import { ArrowDownUp, ArrowRight, CarFront, Loader2, Plus, Route, X } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { DateTimePicker } from '@/components/DateTimePicker'
import { FormAlert, LabeledField } from '@/components/form'
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter } from '@/components/ui/card'
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty'
import { FieldDescription, FieldError, FieldGroup, FieldLegend, FieldSet } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ROUTES } from '@/constants/routes'
import { formatFare, formatKm } from '@/lib/format'
import { ApiError } from '@/services/api'
import { kmBetween, type LatLng } from '@/features/shared/map/map'
import { PlaceInput } from '@/features/shared/places/components/PlaceInput'
import { useRoadRoute } from '@/features/shared/places/hooks/useRoadRoute'
import type { Ride } from '@/features/shared/rides/api/rideSchema'
import type { Vehicle } from '@/features/shared/vehicles/api/vehicleSchema'
import { rideFormSchema, type RideFormValues } from '../api/ridesSchema'
import { useCreateRide } from '../hooks/useCreateRide'
import { useUpdateRide } from '../hooks/useUpdateRide'
import {
  fareRange,
  inDrivingOrder,
  priceErrorsByPair,
  pricePairs,
  pricesWithoutStop,
  toRideBody,
  toRideFormValues,
} from '../rides'
import { RoutePreviewMap } from './RoutePreviewMap'

const EMPTY_RIDE: RideFormValues = {
  origin: null,
  destination: null,
  departureTime: '',
  estimatedCost: '',
  vehicleId: '',
  stopovers: [],
  prices: {},
}

// No ride → "Post" (empty form, POST). A ride → "Edit" (filled form, PATCH).
type RideFormProps = Readonly<{ vehicles: Vehicle[]; ride?: Ride }>

export function RideForm({ vehicles, ride }: RideFormProps) {
  const createRide = useCreateRide()
  const updateRide = useUpdateRide()
  const save = ride ? updateRide : createRide
  const navigate = useNavigate()

  function done(message: string) {
    toast.success(message)
    navigate(ROUTES.driver.rides)
  }

  const form = useForm({
    defaultValues: ride ? toRideFormValues(ride, vehicles) : EMPTY_RIDE,
    // Check everything on submit, then re-check each change while the driver fixes it.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: rideFormSchema },
    onSubmit: ({ value }) => {
      const body = toRideBody(value)
      if (ride) updateRide.mutate({ id: ride.id, body }, { onSuccess: () => done('Ride updated') })
      else createRide.mutate(body, { onSuccess: () => done('Ride posted') })
    },
  })

  const isSaving = save.isPending
  const origin = useSelector(form.store, (state) => state.values.origin)
  const destination = useSelector(form.store, (state) => state.values.destination)
  const stopovers = useSelector(form.store, (state) => state.values.stopovers)
  const prices = useSelector(form.store, (state) => state.values.prices)
  const stopLabels = [
    origin?.label ?? 'Start',
    ...stopovers.map((stop, index) => stop?.label ?? `Stop ${index + 1}`),
    destination?.label ?? 'End',
  ]
  const pairs = pricePairs(stopLabels.length)
  const places = [origin, ...stopovers, destination]

  function allowedFare(from: number, to: number): string | undefined {
    const start = places[from]
    const end = places[to]
    if (!start || !end) return undefined
    const { min, max } = fareRange(start, end)
    return `Allowed ${formatFare(String(min))}–${formatFare(String(max))}`
  }

  const stops = useMemo(() => stopovers.filter((stop) => stop !== null), [stopovers])
  const route = useMemo(
    (): LatLng[] | undefined =>
      origin && destination
        ? [
            [origin.lat, origin.lng],
            ...stops.map((stop): LatLng => [stop.lat, stop.lng]),
            [destination.lat, destination.lng],
          ]
        : undefined,
    [origin, stops, destination],
  )
  const road = useRoadRoute(route)
  // The legs match the price pairs only once every stop row has a place.
  const legsKm = road.data && stops.length === stopovers.length ? road.data.legsKm : undefined
  const reordered = origin ? inDrivingOrder(origin, stopovers, prices) : undefined

  // A price the server rejected shows its message under its own box, until the driver changes that price.
  const sentPrices = (ride ? updateRide.variables?.body : createRide.variables)?.prices ?? []
  const serverPriceErrors =
    save.error instanceof ApiError ? priceErrorsByPair(save.error.details.prices ?? [], stopLabels) : {}
  function priceError(key: string): string | undefined {
    const sent = sentPrices.find((price) => `${price.fromPosition}-${price.toPosition}` === key)
    return sent && Number(sent.price) === Number(prices[key]) ? serverPriceErrors[key] : undefined
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <Card>
        <form
          noValidate
          className="flex flex-col gap-6"
          onSubmit={(event) => {
            event.preventDefault()
            void form.handleSubmit()
          }}
        >
          <CardContent>
            <FieldGroup>
              {save.isError && Object.keys(serverPriceErrors).length === 0 && (
                <FormAlert>{save.error.message}</FormAlert>
              )}

              <div className="flex flex-col gap-5">
                <form.Field name="origin">
                  {(field) => (
                    <LabeledField name={field.name} label="From" errors={field.state.meta.errors}>
                      <PlaceInput
                        id={field.name}
                        value={field.state.value}
                        onChange={field.handleChange}
                        placeholder="Where does the ride start?"
                        aria-invalid={!field.state.meta.isValid}
                      />
                    </LabeledField>
                  )}
                </form.Field>

                <form.Field name="destination">
                  {(field) => (
                    <LabeledField name={field.name} label="To" errors={field.state.meta.errors}>
                      <PlaceInput
                        id={field.name}
                        value={field.state.value}
                        onChange={field.handleChange}
                        placeholder="Where does it end?"
                        aria-invalid={!field.state.meta.isValid}
                      />
                    </LabeledField>
                  )}
                </form.Field>

                {/* Adding or removing a stop moves every later stop's position, so the old prices no longer fit. */}
                <form.Field name="stopovers" mode="array">
                  {(stopsField) => (
                    <>
                      {stopsField.state.value.map((_, index) => (
                        <form.Field key={index} name={`stopovers[${index}]`}>
                          {(field) => (
                            <LabeledField
                              name={field.name}
                              label={`Stop ${index + 1}`}
                              errors={field.state.meta.errors}
                            >
                              <div className="flex gap-2">
                                <div className="min-w-0 flex-1">
                                  <PlaceInput
                                    id={field.name}
                                    value={field.state.value}
                                    onChange={field.handleChange}
                                    placeholder="Where do you stop on the way?"
                                    aria-invalid={!field.state.meta.isValid}
                                  />
                                </div>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  aria-label={`Remove stop ${index + 1}`}
                                  disabled={isSaving}
                                  onClick={() => {
                                    stopsField.removeValue(index)
                                    form.setFieldValue('prices', (current) => pricesWithoutStop(current, index + 1))
                                  }}
                                >
                                  <X />
                                </Button>
                              </div>
                            </LabeledField>
                          )}
                        </form.Field>
                      ))}
                      {stopsField.state.value.length < 3 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="w-fit"
                          disabled={isSaving}
                          onClick={() => {
                            stopsField.pushValue(null)
                            form.setFieldValue('prices', {})
                          }}
                        >
                          <Plus data-icon="inline-start" />
                          Add stop
                        </Button>
                      )}
                      {reordered && (
                        <Alert>
                          <ArrowDownUp />
                          <AlertTitle>These stops look out of order</AlertTitle>
                          <AlertDescription>
                            Going by distance from {origin?.label}, you reach{' '}
                            {reordered.stopovers.map((stop) => stop.label).join(', then ')}.
                          </AlertDescription>
                          <AlertAction>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                form.setFieldValue('stopovers', reordered.stopovers)
                                form.setFieldValue('prices', reordered.prices)
                              }}
                            >
                              Put in driving order
                            </Button>
                          </AlertAction>
                        </Alert>
                      )}
                    </>
                  )}
                </form.Field>
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <form.Field name="departureTime">
                  {(field) => (
                    <LabeledField name={field.name} label="Departure" errors={field.state.meta.errors}>
                      <DateTimePicker
                        id={field.name}
                        value={field.state.value}
                        onChange={field.handleChange}
                        disablePastDates
                        disabled={isSaving}
                        aria-invalid={!field.state.meta.isValid}
                      />
                    </LabeledField>
                  )}
                </form.Field>

                {stopovers.length === 0 && (
                  <form.Field name="estimatedCost">
                    {(field) => (
                      <LabeledField
                        name={field.name}
                        label="Fare per seat (₹)"
                        description={['What each rider pays for the whole trip.', allowedFare(0, 1)]
                          .filter(Boolean)
                          .join(' ')}
                        errors={field.state.meta.errors}
                      >
                        <Input
                          id={field.name}
                          inputMode="decimal"
                          placeholder="1200"
                          value={field.state.value}
                          onChange={(event) => field.handleChange(event.target.value)}
                          onBlur={field.handleBlur}
                          disabled={isSaving}
                          aria-invalid={!field.state.meta.isValid}
                        />
                      </LabeledField>
                    )}
                  </form.Field>
                )}
              </div>

              {stopovers.length > 0 && (
                <form.Field name="prices">
                  {(field) => (
                    <FieldSet data-invalid={!field.state.meta.isValid}>
                      <FieldLegend>Fares per seat (₹)</FieldLegend>
                      <FieldDescription>
                        What a rider pays from one stop to another, with the road km between them. Adding a stop clears
                        these.
                      </FieldDescription>
                      <div className="flex flex-col gap-4">
                        {stopLabels.slice(0, -1).map((fromLabel, from) => (
                          <div key={from} className="flex flex-col gap-2">
                            <span className="text-sm font-medium">From {fromLabel}</span>
                            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                              {pairs
                                .filter((pair) => pair.from === from)
                                .map(({ to, key }) => (
                                  <div key={key} className="flex min-w-0 flex-col gap-1">
                                    <Label
                                      htmlFor={`prices-${key}`}
                                      className="min-w-0 gap-1 text-xs text-muted-foreground"
                                    >
                                      <ArrowRight className="size-3 shrink-0" />
                                      <span className="truncate">
                                        {stopLabels[to]}
                                        {legsKm && ` · ${formatKm(kmBetween(legsKm, from, to))}`}
                                      </span>
                                    </Label>
                                    <Input
                                      id={`prices-${key}`}
                                      inputMode="decimal"
                                      placeholder="350"
                                      value={field.state.value[key] ?? ''}
                                      onChange={(event) =>
                                        field.handleChange((prices) => ({ ...prices, [key]: event.target.value }))
                                      }
                                      onBlur={field.handleBlur}
                                      disabled={isSaving}
                                      aria-invalid={
                                        (!field.state.meta.isValid && !field.state.value[key]?.trim()) ||
                                        priceError(key) !== undefined
                                      }
                                    />
                                    {priceError(key) ? (
                                      <FieldError>{priceError(key)}</FieldError>
                                    ) : (
                                      <FieldDescription className="text-xs">{allowedFare(from, to)}</FieldDescription>
                                    )}
                                  </div>
                                ))}
                            </div>
                          </div>
                        ))}
                      </div>
                      <FieldError errors={field.state.meta.errors.slice(0, 1)} />
                    </FieldSet>
                  )}
                </form.Field>
              )}

              <form.Field name="vehicleId">
                {(field) => (
                  <LabeledField
                    name={field.name}
                    label="Vehicle"
                    description="Its seats become the ride's seats."
                    errors={field.state.meta.errors}
                  >
                    <Select value={field.state.value} onValueChange={field.handleChange} disabled={isSaving}>
                      <SelectTrigger id={field.name} className="w-full" aria-invalid={!field.state.meta.isValid}>
                        <SelectValue placeholder="Choose an approved vehicle" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          {vehicles.map((vehicle) => (
                            <SelectItem key={vehicle.id} value={vehicle.id}>
                              {vehicle.make} {vehicle.model} · {vehicle.plateNumber} · {vehicle.seatCapacity} seats
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </LabeledField>
                )}
              </form.Field>
            </FieldGroup>
          </CardContent>

          <CardFooter className="justify-end gap-2">
            <Button variant="outline" asChild>
              <Link to={ROUTES.driver.rides}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 data-icon="inline-start" className="animate-spin" />}
              {ride ? 'Save changes' : 'Post ride'}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <RoutePreviewMap origin={origin} stops={stops} destination={destination} route={route} road={road.data} />
    </div>
  )
}

export function NoApprovedVehicle() {
  return (
    <Empty className="max-w-2xl rounded-xl border border-dashed bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <CarFront />
        </EmptyMedia>
        <EmptyTitle>No approved vehicle yet</EmptyTitle>
        <EmptyDescription>
          A ride needs a vehicle an admin has approved. Its seats become the ride's seats.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link to={ROUTES.driver.vehicles}>Go to My Vehicles</Link>
        </Button>
      </EmptyContent>
    </Empty>
  )
}

export function RideNotFound() {
  return (
    <Empty className="max-w-2xl rounded-xl border border-dashed bg-card">
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Route />
        </EmptyMedia>
        <EmptyTitle>Ride not found</EmptyTitle>
        <EmptyDescription>It isn't one of your rides, or the link is wrong.</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button asChild>
          <Link to={ROUTES.driver.rides}>Back to My Rides</Link>
        </Button>
      </EmptyContent>
    </Empty>
  )
}
