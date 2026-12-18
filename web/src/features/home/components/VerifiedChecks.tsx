import { CircleCheck } from 'lucide-react'

const CHECKS = ['Phone verified by SMS', 'RC checked by our team', 'Driving licence checked']

export function VerifiedChecks() {
  return (
    <ul aria-hidden className="flex flex-col gap-2">
      {CHECKS.map((check) => (
        <li key={check} className="flex items-center gap-3 rounded-xl bg-muted px-4 py-3 text-sm font-medium">
          <CircleCheck className="size-5 shrink-0 text-primary" />
          {check}
        </li>
      ))}
    </ul>
  )
}
