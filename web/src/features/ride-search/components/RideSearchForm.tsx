import { Search } from 'lucide-react'
import Form from 'next/form'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select'
import { ROUTES } from '@/constants/routes'
import { cn } from '@/lib/utils'

import { CITIES, SEAT_OPTIONS, type RideSearch } from '../rideSearch'

type RideSearchFormProps = Readonly<{ defaults?: RideSearch; className?: string }>

const FIELD = 'flex flex-col gap-1.5 rounded-xl px-3 py-2 transition-colors focus-within:bg-muted hover:bg-muted'
const CONTROL = 'w-full [&_select]:h-9 [&_select]:border-0 [&_select]:px-0 [&_select]:text-base [&_select]:shadow-none'

// A plain GET form: submitting goes to /rides?from=…&to=…&date=…&seats=… (next/form makes it a client-side
// navigation, and it still works without JavaScript).
export function RideSearchForm({ defaults, className }: RideSearchFormProps) {
  return (
    <Form
      action={ROUTES.rides}
      className={cn(
        'grid gap-1 rounded-2xl bg-card p-2 text-card-foreground shadow-2xl ring-1 ring-foreground/10 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_6rem_auto]',
        className,
      )}
    >
      <div className={FIELD}>
        <Label htmlFor="search-from" className="text-xs text-muted-foreground">
          Leaving from
        </Label>
        <NativeSelect
          id="search-from"
          name="from"
          required
          defaultValue={defaults?.from?.slug ?? ''}
          className={CONTROL}
        >
          <NativeSelectOption value="" disabled>
            Choose a city
          </NativeSelectOption>
          {CITIES.map(({ slug, label }) => (
            <NativeSelectOption key={slug} value={slug}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className={FIELD}>
        <Label htmlFor="search-to" className="text-xs text-muted-foreground">
          Going to
        </Label>
        <NativeSelect id="search-to" name="to" required defaultValue={defaults?.to?.slug ?? ''} className={CONTROL}>
          <NativeSelectOption value="" disabled>
            Choose a city
          </NativeSelectOption>
          {CITIES.map(({ slug, label }) => (
            <NativeSelectOption key={slug} value={slug}>
              {label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className={FIELD}>
        <Label htmlFor="search-date" className="text-xs text-muted-foreground">
          Date (optional)
        </Label>
        <Input
          id="search-date"
          name="date"
          type="date"
          defaultValue={defaults?.date}
          className="h-9 border-0 px-0 text-base shadow-none focus-visible:ring-0"
        />
      </div>
      <div className={FIELD}>
        <Label htmlFor="search-seats" className="text-xs text-muted-foreground">
          Seats
        </Label>
        <NativeSelect id="search-seats" name="seats" defaultValue={String(defaults?.seats ?? 1)} className={CONTROL}>
          {SEAT_OPTIONS.map((seats) => (
            <NativeSelectOption key={seats} value={seats}>
              {seats}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <Button type="submit" size="lg" className="h-auto min-h-12 rounded-xl px-6 sm:col-span-2 lg:col-span-1">
        <Search data-icon="inline-start" />
        Search
      </Button>
    </Form>
  )
}
