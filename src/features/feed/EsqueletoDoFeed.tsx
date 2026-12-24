import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useEspera } from '@/lib/espera'

export function EsqueletoDoFeed() {
  useEspera(true)
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Carregando o feed…</span>
      {[0, 1, 2].map((indice) => (
        <Card key={indice} className="flex flex-col gap-3 p-4">
          <div className="flex items-center gap-3">
            <Skeleton className="size-10 rounded-full" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
          <div className="flex h-11 items-center">
            <Skeleton className="h-5 w-48" />
          </div>
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-7" />
          <div className="flex gap-2">
            <Skeleton className="h-8 w-40 rounded-full" />
            <Skeleton className="h-8 w-20 rounded-full" />
          </div>
        </Card>
      ))}
    </div>
  )
}
