import { ChevronLeft } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'

export function Voltar({ padrao }: { padrao: string }) {
  const navigate = useNavigate()
  const { state } = useLocation()

  function voltar() {
    const posicao = (window.history.state as { idx?: number } | null)?.idx ?? 0
    const repetida = typeof state === 'object' && state !== null && 'entradaRepetida' in state && state.entradaRepetida === true
    const passos = repetida ? 2 : 1
    if (posicao >= passos) {
      void navigate(-passos)
    } else {
      void navigate(padrao)
    }
  }

  return (
    <Button
      type="button"
      data-voltar-fixo
      variant="livre"
      onClick={voltar}
      className="vidro-medio self-start justify-self-start max-lg:vidro max-lg:fixed max-lg:top-[max(0.75rem,env(safe-area-inset-top))] max-lg:left-4 max-lg:z-30 max-lg:size-12 max-lg:p-0 max-lg:focus-visible:-outline-offset-4 max-lg:focus-visible:outline-foreground lg:-ml-2 lg:h-11 lg:pr-4 lg:pl-2 lg:hover:bg-current/10"
    >
      <ChevronLeft aria-hidden="true" className="max-lg:size-6!" />
      <span className="max-lg:sr-only">Voltar</span>
    </Button>
  )
}
