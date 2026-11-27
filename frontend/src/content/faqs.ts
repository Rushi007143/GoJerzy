import type { Policies } from '../config/policies'

export type FaqCategory = 'booking' | 'airport' | 'family' | 'changes' | 'tours' | 'area'

export const faqCategoryLabels: Record<FaqCategory, string> = {
  booking: 'Booking and fares',
  airport: 'Airport pickups',
  family: 'Families, groups and luggage',
  changes: 'Changes, cancellations and payment',
  tours: 'Private tours',
  area: 'Where we go',
}

export interface Faq {
  id: string
  category: FaqCategory
  question: string
  /** Answer text. Policy-backed answers use the configured policy when one is set. */
  answer: (policies: Policies) => string
  /** Shown on the homepage preview. */
  featured?: boolean
}

export const faqs: Faq[] = [
  {
    id: 'request-confirmed',
    category: 'booking',
    featured: true,
    question: 'Is my ride confirmed as soon as I send a request?',
    answer: () =>
      'Not yet. Sending a request lets us check availability for your date and time. Your ride is confirmed once we reply to approve it with the fare and pickup details — by phone, WhatsApp or email.',
  },
  {
    id: 'fares',
    category: 'booking',
    question: 'How much will my ride cost?',
    answer: () =>
      'Fares depend on the distance, the time of day, the vehicle and any extra stops or waiting. We give you the fare when we confirm your request, before you commit to anything.',
  },
  {
    id: 'how-to-book',
    category: 'booking',
    question: 'What is the fastest way to book?',
    answer: () =>
      'Use the booking form on this site, or send the same details on WhatsApp straight from the form. You can also call us. Booking ahead gives you the best chance of getting the time you want.',
  },
  {
    id: 'private',
    category: 'booking',
    question: 'Are rides shared with other passengers?',
    answer: () => 'No. Every gojerzy ride is private — just you and the people traveling with you.',
  },
  {
    id: 'airport-pickup',
    category: 'airport',
    featured: true,
    question: 'How do airport pickups work?',
    answer: () =>
      'Add your airline, flight number and terminal when you book. Before your travel day we confirm where and when to meet, and we stay in touch on the day by phone or WhatsApp.',
  },
  {
    id: 'flight-delay',
    category: 'airport',
    featured: true,
    question: 'What happens if my flight is delayed?',
    answer: (p) =>
      p.flightDelays ??
      'Include your flight number with your request so your pickup can be planned around your actual arrival time. Waiting-time terms are confirmed with your booking.',
  },
  {
    id: 'airports-served',
    category: 'airport',
    question: 'Which airports do you serve?',
    answer: () => 'Newark Liberty (EWR), JFK and LaGuardia (LGA). Philadelphia International (PHL) is available on request, subject to availability.',
  },
  {
    id: 'luggage',
    category: 'family',
    featured: true,
    question: 'How much luggage can I bring?',
    answer: (p) =>
      p.luggage ??
      'Tell us how many bags you are bringing in the booking form. We match you with an SUV or a family van that has room for them and confirm before your ride.',
  },
  {
    id: 'child-seats',
    category: 'family',
    question: 'Can you provide car seats for children?',
    answer: (p) =>
      p.childSeats ??
      'Let us know your children’s ages in the special instructions and we will confirm what we can provide. You are always welcome to bring your own car seat.',
  },
  {
    id: 'groups',
    category: 'family',
    question: 'Can our whole family or group ride together?',
    answer: () =>
      'Yes — our family vans are made for that. Tell us the number of adults, children and bags, and if your group is too large for one vehicle we will talk through the options.',
  },
  {
    id: 'changes',
    category: 'changes',
    question: 'How do I change my booking?',
    answer: (p) =>
      p.changes ?? 'Contact us by phone, WhatsApp or email with your booking reference as early as possible, and we will update your ride if we can.',
  },
  {
    id: 'cancellation',
    category: 'changes',
    featured: true,
    question: 'What is your cancellation policy?',
    answer: (p) =>
      p.cancellation ?? 'Cancellation terms are shared with you when we confirm your booking. If your plans change, let us know as soon as you can.',
  },
  {
    id: 'payment',
    category: 'changes',
    question: 'How do I pay?',
    answer: (p) => p.payment ?? 'Accepted payment methods are confirmed with your booking. No payment is taken through this website when you send a request.',
  },
  {
    id: 'tours-custom',
    category: 'tours',
    question: 'Can I customize a private tour?',
    answer: () =>
      'Yes. Every tour is private, so you choose the stops, the pace and how long you spend at each place. Pick a destination on our Tours page or describe your own idea in the booking form.',
  },
  {
    id: 'tours-tickets',
    category: 'tours',
    question: 'Do tours include admission tickets?',
    answer: () =>
      'Tours cover your private transportation. Admission to attractions such as the Statue of Liberty ferry or observation decks is bought separately — we recommend booking those tickets in advance.',
  },
  {
    id: 'areas',
    category: 'area',
    featured: true,
    question: 'Which areas do you cover?',
    answer: () =>
      'We are based in New Jersey and serve Jersey City, Hoboken, Newark, Elizabeth, Edison, Woodbridge, Princeton and surrounding towns, plus Manhattan, Brooklyn, Queens and the Bronx. Trips to Philadelphia, Connecticut, Washington, DC and other destinations are available on request.',
  },
  {
    id: 'hotels',
    category: 'area',
    question: 'Can you pick me up from my hotel?',
    answer: () => 'Yes. We pick up from hotels, homes, apartments and offices — just enter the address in the booking form.',
  },
]
