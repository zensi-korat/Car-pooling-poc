// The faint dot texture behind the dark page openings, fading out towards the bottom left.
export function DotGrid() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 -z-10 bg-[radial-gradient(var(--color-background)_1px,transparent_1px)] mask-[radial-gradient(ellipse_at_top_right,black,transparent_70%)] bg-size-[24px_24px] opacity-15"
    />
  )
}
