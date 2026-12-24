import { Logo } from '@/components/brand/Logo'
import { Skeleton } from '@/components/ui/skeleton'
import { useEspera } from '@/lib/espera'

export function EstruturaNeutra() {
  useEspera(true, true)

  return (
    <div role="status" className="flex min-h-dvh flex-col px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <span className="sr-only">Carregando…</span>
      <div className="mx-auto w-full max-w-lg">
        <Logo />
      </div>
      <div className="mx-auto flex w-full max-w-lg flex-col gap-4 py-8">
        <Skeleton className="h-10 w-2/3" />
        <Skeleton className="h-14 rounded-full" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
    </div>
  )
}
