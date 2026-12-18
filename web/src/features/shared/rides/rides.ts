const RUPEES = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  trailingZeroDisplay: 'stripIfInteger',
})
const DAY = new Intl.DateTimeFormat('en-IN', {
  timeZone: 'Asia/Kolkata',
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const TIME = new Intl.DateTimeFormat('en-IN', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' })

// The server sends money as a decimal string ("150" or "150.50").
export function formatPrice(price: string): string {
  return RUPEES.format(Number(price))
}

// An ISO date-time → its day and time in India: { day: 'Sun, 20 Dec', time: '7:30 am' }.
export function formatDeparture(isoDate: string): { day: string; time: string } {
  const date = new Date(isoDate)
  return { day: DAY.format(date), time: TIME.format(date) }
}
