import { Spinner, atrasoDoSpinner } from '@/components/ui/spinner'
import { useEspera } from '@/lib/espera'
import { useAtraso } from '@/lib/useAtraso'
import { cn } from '@/lib/utils'

export function CarregandoTela({ className }: { className?: string }) {
  const passou = useAtraso(atrasoDoSpinner)
  useEspera(true)

  return (
    <div role="status" className={cn('flex flex-col items-center gap-3 py-16 text-muted-foreground in-data-[slot=topo]:text-topo-texto', className)}>
      <Spinner className="size-8" />
      <span className={cn(!passou && 'opacity-0')}>Carregando…</span>
    </div>
  )
}
