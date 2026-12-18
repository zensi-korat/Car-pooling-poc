import { Reveal } from '@/components/motion'

type SectionHeadingProps = Readonly<{ eyebrow: string; title: string }>

export function SectionHeading({ eyebrow, title }: SectionHeadingProps) {
  return (
    <Reveal className="flex max-w-3xl flex-col gap-3">
      <p className="text-sm font-semibold tracking-widest text-primary uppercase">{eyebrow}</p>
      <h2 className="text-4xl font-bold tracking-tight text-balance sm:text-5xl">{title}</h2>
    </Reveal>
  )
}
