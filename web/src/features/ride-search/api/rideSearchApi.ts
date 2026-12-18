import { mockSearchRides } from './rideSearchMock'
import { rideSearchResultSchema, type RideSearchResult, type SearchRidesParams } from './rideSearchSchema'

// GET /api/public/rides/search → at most 5 matching rides (nearest first) and the total number of matches.
// 400 missing or invalid coordinates. Not built on the backend yet: until then this checks the mock with the schema.
export async function searchPublicRides(params: SearchRidesParams): Promise<RideSearchResult> {
  return rideSearchResultSchema.parse(mockSearchRides(params))
}
