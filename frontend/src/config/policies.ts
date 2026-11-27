/**
 * Business policies shown in the FAQ and on service pages.
 *
 * Leave a value as null until the business has decided it. The site then
 * shows a neutral answer ("we confirm this when you book") instead of an
 * invented rule. Once the backend is running, these can also be edited in
 * Admin → Settings without redeploying.
 */
export interface Policies {
  /** How cancellations work and any fees. */
  cancellation: string | null
  /** How customers change a booking. */
  changes: string | null
  /** Waiting time / flight delay handling for airport pickups. */
  flightDelays: string | null
  /** Accepted payment methods, e.g. "Cash, card and Zelle". */
  payment: string | null
  /** Luggage guidance per vehicle. */
  luggage: string | null
  /** Child / booster seat availability. */
  childSeats: string | null
}

export const defaultPolicies: Policies = {
  cancellation: null,
  changes: null,
  flightDelays: null,
  payment: null,
  luggage: null,
  childSeats: null,
}
