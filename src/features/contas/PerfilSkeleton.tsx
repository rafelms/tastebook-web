import { TopoColorido } from '@/components/layout/TopoColorido'
import { Skeleton } from '@/components/ui/skeleton'
import { useEspera } from '@/lib/espera'
import { cn } from '@/lib/utils'
import { coluna, formaDoPerfil } from './formato'

export function PerfilSkeleton({ comAcoes = false }: { comAcoes?: boolean }) {
  useEspera(true)

  return (
    <TopoColorido tom="neutro" classeDaForma={formaDoPerfil}>
      <div role="status" className={cn(coluna, 'flex flex-col gap-5 lg:pt-6', comAcoes && 'max-[20.625rem]:min-h-[19.5rem]')}>
        <span className="sr-only">Carregando perfil…</span>
        <div className="flex items-center gap-4">
          <Skeleton className="size-22 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-8 w-3/4" />
            <Skeleton className="h-5 w-1/3" />
          </div>
        </div>
        <Skeleton className="h-6 w-1/2" />
        <div className="flex gap-7">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-8 w-28" />
        </div>
        {comAcoes && (
          <div className="flex gap-3">
            <Skeleton className="h-12 w-40 rounded-full" />
            <Skeleton className="h-12 w-24 rounded-full" />
          </div>
        )}
      </div>
    </TopoColorido>
  )
}
