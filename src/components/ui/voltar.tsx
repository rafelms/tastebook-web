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
    <Button type="button" variant="ghost" size="sm" onClick={voltar} className="-ml-2 self-start pr-4 pl-2 text-base">
      <ChevronLeft aria-hidden="true" />
      Voltar
    </Button>
  )
}
