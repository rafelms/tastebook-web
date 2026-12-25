import { Skeleton } from '@/components/ui/skeleton'
import { useEspera } from '@/lib/espera'
import { SimpleShell } from './SimpleShell'

export function EstruturaNeutra({ larga = false }: { larga?: boolean }) {
  useEspera(true, true)

  return (
    <SimpleShell larga={larga}>
      <div role="status" className="flex flex-col gap-4">
        <span className="sr-only">Carregando…</span>
        <Skeleton className="bg-foreground/10 h-10 w-2/3" />
        <Skeleton className="bg-foreground/10 h-13 rounded-full" />
        <Skeleton className="bg-foreground/10 h-12 rounded-lg" />
        <Skeleton className="bg-foreground/10 h-12 rounded-lg" />
        <Skeleton className="bg-foreground/10 h-14 rounded-full" />
      </div>
    </SimpleShell>
  )
}
