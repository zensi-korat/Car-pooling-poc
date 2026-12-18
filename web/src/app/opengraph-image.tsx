import { SHARE_IMAGE_SIZE, shareImage } from '@/lib/shareImage'

// The picture shown when any page of the site is shared, unless a route has its own opengraph-image.
export const size = SHARE_IMAGE_SIZE
export const contentType = 'image/png'
export const alt = 'Pool: share the ride, split the cost.'

export default function OpengraphImage() {
  return shareImage({
    eyebrow: 'Car-pooling in India',
    title: 'Share the ride. Split the cost.',
    text: 'Daily commutes and city-to-city trips with verified drivers.',
  })
}
