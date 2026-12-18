import type { Testimonial } from './testimonialsSchema'

// Stand-in for GET /api/public/testimonials until the backend has it. Placeholder people and quotes for the layout
// only: the real ones come from the admin panel, and these must not go live.
export const testimonialsMock: Testimonial[] = [
  {
    id: 't-1',
    name: 'Asha P.',
    role: 'RIDER',
    city: 'Vadodara',
    quote: 'I get picked up two streets from home every morning. Cheaper than the bus and I arrive on time.',
    order: 1,
  },
  {
    id: 't-2',
    name: 'Ravi K.',
    role: 'DRIVER',
    city: 'Ahmedabad',
    quote: 'I drive to Vadodara for work anyway. Two riders a day cover most of my fuel.',
    order: 2,
  },
  {
    id: 't-3',
    name: 'Meera S.',
    role: 'RIDER',
    city: 'Pune',
    quote: 'Booking only my stretch from Lonavala made weekend trips home so much easier.',
    order: 3,
  },
  {
    id: 't-4',
    name: 'Karan D.',
    role: 'DRIVER',
    city: null,
    quote: 'Adding stops on my route means the seats fill up even when nobody goes all the way.',
    order: 4,
  },
  {
    id: 't-5',
    name: 'Priya N.',
    role: 'RIDER',
    city: 'Bengaluru',
    quote: 'Knowing the driver and the car were checked is why I tried it. The notifications are spot on.',
    order: 5,
  },
  {
    id: 't-6',
    name: 'Arjun M.',
    role: 'DRIVER',
    city: 'Surat',
    quote: 'Posting a ride takes a couple of minutes, and I can see exactly who booked which seat.',
    order: 6,
  },
]
