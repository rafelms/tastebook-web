import type { ReactNode } from 'react'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { Skeleton } from '@/components/ui/skeleton'
import { useEspera } from '@/lib/espera'
import { classeDaNota, classeDoRegistrar, formaDoRestaurante, grideDoConteudo, grideDoTopo } from './formato'
import { cn } from '@/lib/utils'

export function EsqueletoDoRestaurante({ voltar }: { voltar: ReactNode }) {
  useEspera(true)

  return (
    <div className="flex flex-col gap-8">
      <TopoColorido comVoltar classeDaForma={formaDoRestaurante}>
        <div className={grideDoTopo}>
          {voltar}
          <div className="flex min-w-0 flex-col gap-1.5 xl:col-start-1">
            <Skeleton className="h-11.25 w-2/3 lg:h-15" />
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-5 w-3/4" />
          </div>
          <div className={cn('flex items-end gap-3', classeDaNota)}>
            <Skeleton className="h-[calc(0.95*clamp(5.5rem,36vw,8.5rem))] w-44 xl:h-40 xl:w-56" />
            <Skeleton className="mb-2 h-12 min-w-28 flex-1 xl:w-36 xl:flex-none" />
          </div>
          <Skeleton className={cn('rounded-full lg:w-48', classeDoRegistrar)} />
        </div>
      </TopoColorido>
      <div role="status" className={grideDoConteudo}>
        <span className="sr-only">Carregando restaurante…</span>
        <Skeleton className="h-64" />
        <Skeleton className="h-48" />
      </div>
    </div>
  )
}
