import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useEspera } from '@/lib/espera'

export function Esqueletos({ rotulo, className }: { rotulo: string; className?: string }) {
  useEspera(true)
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">{rotulo}</span>
      <Skeleton className={cn('h-24', className)} />
      <Skeleton className={cn('h-24', className)} />
      <Skeleton className={cn('h-24', className)} />
    </div>
  )
}
