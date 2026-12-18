import type { Faq } from './faqSchema'

// Stand-in for GET /api/public/faqs until the backend has it. Same shape as the real response.
export const faqMock: Faq[] = [
  {
    id: 'general-1',
    category: 'GENERAL',
    order: 1,
    question: 'What is Pool?',
    answer:
      'Pool is a car-pooling service. Drivers with empty seats post their trips, and people going the same way book a seat and share the cost.',
  },
  {
    id: 'general-2',
    category: 'GENERAL',
    order: 2,
    question: 'Does it cost anything to join?',
    answer: 'No. Creating an account is free, for riders and drivers.',
  },
  {
    id: 'riders-1',
    category: 'RIDERS',
    order: 1,
    question: 'How do I find a ride?',
    answer:
      'Enter where you start and where you are going, and optionally a date and how many seats you need. Pool shows upcoming rides with a stop near both places, nearest first.',
  },
  {
    id: 'riders-2',
    category: 'RIDERS',
    order: 2,
    question: 'Can I get on or off in the middle of a route?',
    answer:
      'Yes. Drivers add stops along their route, and you can book from any stop to any later stop. You only pay for that stretch.',
  },
  {
    id: 'riders-3',
    category: 'RIDERS',
    order: 3,
    question: 'How many seats can I book?',
    answer: 'From 1 to 8 in one booking, as long as the ride has that many free seats on every part of your stretch.',
  },
  {
    id: 'riders-4',
    category: 'RIDERS',
    order: 4,
    question: 'Can I cancel a booking?',
    answer: 'Yes, from My bookings in the app. Your seats go back to the ride so someone else can book them.',
  },
  {
    id: 'drivers-1',
    category: 'DRIVERS',
    order: 1,
    question: 'How do I start offering rides?',
    answer:
      'Sign up, verify your phone number, then add your vehicle with its RC and your driving licence. Once our team approves the vehicle, you can post rides.',
  },
  {
    id: 'drivers-2',
    category: 'DRIVERS',
    order: 2,
    question: 'How is the price decided?',
    answer:
      'You set the per-seat price for each part of your route when you post the ride, within a fair range that Pool checks for that route.',
  },
  {
    id: 'drivers-3',
    category: 'DRIVERS',
    order: 3,
    question: 'What happens if I cancel a ride?',
    answer: 'Every booking on the ride is cancelled too, and each rider is notified straight away.',
  },
  {
    id: 'payments-1',
    category: 'PAYMENTS',
    order: 1,
    question: 'When do I see the price?',
    answer:
      'Every search result shows the per-seat price for your stretch before you book. If the price changes before you confirm, you are asked to check the new one first.',
  },
  {
    id: 'payments-2',
    category: 'PAYMENTS',
    order: 2,
    question: 'Do I pay for the whole trip?',
    answer: 'No. You pay for the stretch you travel, from your pickup stop to your drop stop.',
  },
  {
    id: 'safety-1',
    category: 'SAFETY',
    order: 1,
    question: 'How does Pool check who people are?',
    answer: 'Every account verifies its phone number with an SMS code when it signs up.',
  },
  {
    id: 'safety-2',
    category: 'SAFETY',
    order: 2,
    question: 'Are vehicles checked?',
    answer:
      'Yes. Before a vehicle can carry riders, our team reviews its RC and the driver’s licence. A vehicle that is not approved cannot be used to post rides.',
  },
]
