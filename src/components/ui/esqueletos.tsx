import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useEspera } from '@/lib/espera'

type EsqueletosProps = {
  rotulo: string
  className?: string
  agrupado?: boolean
}

export function Esqueletos({ rotulo, className, agrupado = false }: EsqueletosProps) {
  useEspera(true)

  if (agrupado) {
    return (
      <Card role="status" className="divide-y divide-border">
        <span className="sr-only">{rotulo}</span>
        {[0, 1, 2].map((linha) => (
          <div key={linha} data-slot="linha-do-esqueleto" className={cn('flex flex-col justify-center gap-2 px-(--margem)', className)}>
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/3" />
          </div>
        ))}
      </Card>
    )
  }

  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">{rotulo}</span>
      <Skeleton className={cn('h-24', className)} />
      <Skeleton className={cn('h-24', className)} />
      <Skeleton className={cn('h-24', className)} />
    </div>
  )
}
