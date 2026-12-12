import { describe, expect, it } from 'vitest'
import { rideFormSchema, type RideFormValues } from '../api/ridesSchema'

const ahmedabad = { id: 'a', label: 'Ahmedabad', address: 'Gujarat', lat: 23.0225, lng: 72.5714 }
const vadodara = { id: 'v', label: 'Vadodara', address: 'Gujarat', lat: 22.3072, lng: 73.1812 }
const surat = { id: 's', label: 'Surat', address: 'Gujarat', lat: 21.1702, lng: 72.8311 }

const plainRide: RideFormValues = {
  origin: ahmedabad,
  destination: surat,
  departureTime: '2099-01-01T09:00',
  estimatedCost: '650',
  vehicleId: 'v1',
  stopovers: [],
  prices: {},
}
const viaVadodara: RideFormValues = {
  ...plainRide,
  estimatedCost: '',
  stopovers: [vadodara],
  prices: { '0-1': '320', '0-2': '650', '1-2': '380' },
}

// The fields that failed, e.g. ['estimatedCost'].
function failedFields(values: RideFormValues) {
  const result = rideFormSchema.safeParse(values)
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join('.'))
}

describe('rideFormSchema', () => {
  it('accepts a ride without stopovers that has a total fare', () => {
    expect(failedFields(plainRide)).toEqual([])
  })

  it('needs the total fare, in rupees and paise, when there are no stopovers', () => {
    expect(failedFields({ ...plainRide, estimatedCost: '' })).toEqual(['estimatedCost'])
    expect(failedFields({ ...plainRide, estimatedCost: '12.345' })).toEqual(['estimatedCost'])
  })

  it('with stopovers: no total fare needed, but every pair needs a price', () => {
    expect(failedFields(viaVadodara)).toEqual([])
    expect(failedFields({ ...viaVadodara, prices: { '0-1': '320', '0-2': '650' } })).toEqual(['prices'])
    expect(failedFields({ ...viaVadodara, prices: { ...viaVadodara.prices, '1-2': 'abc' } })).toEqual(['prices'])
  })

  it('shows the fare error together with the other errors, not after them', () => {
    expect(failedFields({ ...plainRide, origin: null, estimatedCost: '' })).toEqual(['origin', 'estimatedCost'])
  })

  it('flags a stop row left empty, and more than 3 stops', () => {
    expect(failedFields({ ...viaVadodara, stopovers: [null] })).toContain('stopovers.0')
    expect(failedFields({ ...viaVadodara, stopovers: [vadodara, vadodara, vadodara, vadodara] })).toContain('stopovers')
  })
})
