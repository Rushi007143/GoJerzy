import type { Policies } from '../config/policies'

export type FaqCategory = 'booking' | 'local' | 'airport' | 'family' | 'changes' | 'tours' | 'area'

export const faqCategoryLabels: Record<FaqCategory, string> = {
  booking: 'Booking and fares',
  local: 'Local rides',
  airport: 'Airport pickups',
  family: 'Families and luggage',
  changes: 'Changes, cancellations and payment',
  tours: 'Private travel and tours',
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
    answer: (p) => p.luggage ?? 'Tell us how many bags you are bringing in the booking form. We confirm there is room in the SUV before your ride.',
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
      'We run one private SUV. Tell us the number of adults, children and bags and we’ll confirm whether everyone fits comfortably before you book.',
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
      'Yes. Every trip is private, so you choose the stops, the pace and how long you spend at each place. Start from a ready-made experience, or build your own day-by-day plan in the trip planner.',
  },
  {
    id: 'tours-tickets',
    category: 'tours',
    question: 'Do tours include admission tickets?',
    answer: () =>
      'Trips cover your private transportation with a driver-host. Admission to attractions such as the Statue of Liberty ferry or observation decks is bought separately, as are parking, tolls and meals unless your quote says otherwise.',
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
  {
    id: 'local-fare',
    category: 'local',
    question: 'How much does a local ride cost?',
    answer: () =>
      'Fares depend on distance, time of day, waiting time and any extra stops. Send your ride request and we reply with the fare before anything is booked — you never pay for a ride you haven’t agreed to.',
  },
  {
    id: 'local-instant',
    category: 'local',
    question: 'Can you pick me up right now?',
    answer: () =>
      'We run one SUV with one driver, so we work by advance request rather than instant pickups. Send your request as early as you can and we’ll tell you quickly whether we can take it.',
  },
  {
    id: 'local-area',
    category: 'local',
    question: 'Where do local rides go?',
    answer: () =>
      'Local rides start around Jersey City and Hudson County and reach nearby towns and cities — for example Hoboken, Weehawken, Newark, Elizabeth, Edison and Woodbridge. Send your route and we confirm whether we can cover it.',
  },
  {
    id: 'one-suv',
    category: 'booking',
    featured: true,
    question: 'How many vehicles do you have?',
    answer: () =>
      'One. gojerzy is a single private SUV with one dedicated driver-host, so every booking — local rides, airport transfers and multi-day trips — shares one calendar. That is why we confirm each request before it’s booked.',
  },
  {
    id: 'multi-day-driver',
    category: 'tours',
    question: 'How do multi-day trips work for the driver?',
    answer: () =>
      'Your driver-host stays with the trip and keeps to reasonable daily driving hours with proper rest between days. Overnight arrangements for the driver are discussed with you and shown in your quote; we never promise unlimited driving hours.',
  },
  {
    id: 'multi-day-costs',
    category: 'tours',
    question: 'What is included in a multi-day quote?',
    answer: () =>
      'Your quote lists exactly what is included and what isn’t. Customer accommodation is usually arranged by you unless we agree otherwise, and parking, tolls, attraction tickets and meals are listed separately. Prices and inclusions are confirmed individually for each trip.',
  },
  {
    id: 'driver-guide',
    category: 'tours',
    question: 'Is the driver a tour guide?',
    answer: () =>
      'Your driver-host shares local suggestions, route ideas and photo stops, but our trips are private transportation rather than licensed guided tours unless your quote says otherwise. We can help you book a licensed guide or guided attraction tour separately.',
  },
]
