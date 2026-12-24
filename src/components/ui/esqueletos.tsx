import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

export function Esqueletos({ rotulo, className }: { rotulo: string; className?: string }) {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">{rotulo}</span>
      <Skeleton className={cn('h-24', className)} />
      <Skeleton className={cn('h-24', className)} />
      <Skeleton className={cn('h-24', className)} />
    </div>
  )
}
