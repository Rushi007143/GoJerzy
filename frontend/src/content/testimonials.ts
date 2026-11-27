/**
 * Customer reviews. Add only genuine reviews from real customers, with their
 * permission. The testimonials section stays hidden while this list is empty.
 */
export interface Testimonial {
  quote: string
  name: string
  context?: string // e.g. "Newark Airport pickup, March 2027"
}

export const testimonials: Testimonial[] = []
