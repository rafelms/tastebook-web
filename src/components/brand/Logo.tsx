import { cn } from '@/lib/utils'
import { BrandMark } from './BrandMark'

type LogoProps = {
  className?: string
}

export function Logo({ className }: LogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-2', className)}>
      <BrandMark className="h-7 w-auto text-brand" />
      <span className="text-2xl font-extrabold tracking-tight">tastebook</span>
    </span>
  )
}
