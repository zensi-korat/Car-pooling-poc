import { ImageResponse } from 'next/og'

// Social share images (WhatsApp, LinkedIn, X…) are 1200 × 630.
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 }

type ShareImageProps = Readonly<{ eyebrow: string; title: string; text: string }>

// Draws the dark Pool card used by every opengraph-image file. ImageResponse can't read Tailwind or CSS variables,
// so this is the one place (with apple-icon) where inline styles and hex colours are required.
export function shareImage({ eyebrow, title, text }: ShareImageProps) {
  return new ImageResponse(
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 72,
        background: 'linear-gradient(135deg, #1f1a17 55%, #6b2f1b)',
        color: '#faf8f6',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, fontSize: 40, fontWeight: 700 }}>
        <div
          style={{
            width: 64,
            height: 64,
            borderRadius: 16,
            background: '#B9532F',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#fff"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2" />
            <circle cx="7" cy="17" r="2" />
            <path d="M9 17h6" />
            <circle cx="17" cy="17" r="2" />
          </svg>
        </div>
        Pool
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ fontSize: 28, color: '#e08a68', textTransform: 'uppercase', letterSpacing: 4 }}>{eyebrow}</div>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1, letterSpacing: -3 }}>{title}</div>
        <div style={{ fontSize: 34, color: '#c9c1bb' }}>{text}</div>
      </div>
    </div>,
    SHARE_IMAGE_SIZE,
  )
}
