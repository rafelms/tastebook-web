import { cn } from '@/lib/utils'
import { BrandMark } from './BrandMark'

type LogoProps = {
  className?: string
}

export function Logo({ className }: LogoProps) {
  return (
    <span data-slot="logo" className={cn('inline-flex items-center gap-2', className)}>
      <BrandMark className="h-7 w-auto text-brand" />
      <span data-slot="nome-da-marca" className="text-[length:min(1.5rem,11vw)] leading-8 font-extrabold tracking-tight">tastebook</span>
    </span>
  )
}
