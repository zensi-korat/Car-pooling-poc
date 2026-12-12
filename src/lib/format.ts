// Display formats shared by several lists. Always India time, whatever the browser's time zone.

const dateTimeFormat = new Intl.DateTimeFormat('en-IN', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
  timeZone: 'Asia/Kolkata',
})

const timeFormat = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })

const dayFormat = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: 'Asia/Kolkata',
})

const fareFormat = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  trailingZeroDisplay: 'stripIfInteger',
})

// "2026-11-12T04:00:00.000Z" → "12 Nov 2026, 9:30 am"
export function formatDateTime(iso: string): string {
  return dateTimeFormat.format(new Date(iso))
}

// "2026-11-12T04:00:00.000Z" → "9:30 am"
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso))
}

// "2026-11-12T04:00:00.000Z" → "Thu, 12 Nov"
export function formatDay(iso: string): string {
  return dayFormat.format(new Date(iso))
}

// Road km from LocationIQ (540.28) → "540 km"
export function formatKm(km: number): string {
  return `${Math.round(km).toLocaleString('en-IN')} km`
}

// The server sends money as text ("1200.00") → "₹1,200"
export function formatFare(amount: string): string {
  return fareFormat.format(Number(amount))
}
