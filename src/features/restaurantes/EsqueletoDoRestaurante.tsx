import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useEspera } from '@/lib/espera'

export function EsqueletoDoRestaurante() {
  useEspera(true)

  return (
    <div role="status" className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_20rem] xl:gap-x-10">
      <span className="sr-only">Carregando restaurante…</span>
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-5 w-3/4" />
        </div>
        <Card className="flex items-center gap-5 p-5">
          <Skeleton className="h-15 w-28" />
          <Skeleton className="h-10 flex-1" />
        </Card>
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <Skeleton className="h-14 rounded-full" />
        <Skeleton className="h-32" />
      </div>
    </div>
  )
}
