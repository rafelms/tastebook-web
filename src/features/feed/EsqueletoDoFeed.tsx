import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useEspera } from '@/lib/espera'

export function EsqueletoDoFeed() {
  useEspera(true)
  return (
    <div role="status">
      <span className="sr-only">Carregando o feed…</span>
      <Card className="divide-y divide-border">
        {[0, 1, 2].map((indice) => (
          <div key={indice} data-slot="visita-do-esqueleto" className="flex flex-col gap-3 px-(--margem) py-5">
            <div className="flex items-center gap-3">
              <Skeleton className="size-11 rounded-full" />
              <div className="flex flex-col gap-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-16" />
              </div>
            </div>
            <div className="flex h-11 items-center">
              <Skeleton className="h-5 w-48" />
            </div>
            <Skeleton className="h-6" />
            <Skeleton className="h-6" />
          </div>
        ))}
      </Card>
    </div>
  )
}
