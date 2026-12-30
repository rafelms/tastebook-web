import { Skeleton } from '@/components/ui/skeleton'
import { useEspera } from '@/lib/espera'
import { classeDaNota, classeDoRegistrar, grideDoConteudo } from './formato'
import { cn } from '@/lib/utils'

export function EsqueletoDoTopo() {
  return (
    <>
      <div className="flex min-w-0 flex-col gap-1.5 lado:col-start-1">
        <Skeleton className="h-11.25 w-2/3 lg:h-15" />
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="mt-0.5 h-11 w-52 rounded-full" />
      </div>
      <div className={cn('flex flex-wrap items-end gap-x-3 gap-y-6', classeDaNota)}>
        <Skeleton className="h-[calc(0.95*clamp(5.5rem,36vw,8.5rem))] w-44 lado:h-40 lado:w-56" />
        <Skeleton className="mb-2 h-12 min-w-28 flex-1 lado:w-36 lado:flex-none" />
      </div>
      <Skeleton className={cn('rounded-full lg:w-48', classeDoRegistrar)} />
    </>
  )
}

export function EsqueletoDoConteudo() {
  useEspera(true)

  return (
    <div role="status" className={grideDoConteudo}>
      <span className="sr-only">Carregando restaurante…</span>
      <Skeleton className="h-64" />
      <Skeleton className="h-48" />
    </div>
  )
}
