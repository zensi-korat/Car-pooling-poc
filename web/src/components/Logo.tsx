import { Car } from 'lucide-react'
import Link from 'next/link'

import { ROUTES } from '@/constants/routes'

export function Logo() {
  return (
    <Link href={ROUTES.home} className="flex items-center gap-2 text-lg font-bold tracking-tight">
      <Car className="size-6 text-primary" />
      Pool
    </Link>
  )
}
