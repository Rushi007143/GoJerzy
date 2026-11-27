import { randomInt } from 'node:crypto'

// No 0/O, 1/I/L — easy to read out over the phone.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'

/** Booking reference such as "GJZ-7KQ4M2". ~887 million combinations. */
export function generateReference(): string {
  let code = ''
  for (let i = 0; i < 6; i++) code += ALPHABET[randomInt(ALPHABET.length)]
  return `GJZ-${code}`
}

export const REFERENCE_PATTERN = /^GJZ-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{6}$/
