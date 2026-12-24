import { CircleAlert } from 'lucide-react'
import type { RefObject } from 'react'
import { Alert } from '@/components/ui/alert'
import { BotaoTentarDeNovo } from '@/components/ui/botao-tentar-de-novo'
import { mensagemDoErro } from '@/lib/apiError'
import { useContagemDeFalhas } from '@/lib/useContagemDeFalhas'

type ErroDoBlocoProps = {
  erro: unknown
  mensagem?: string
  destinoRef: RefObject<HTMLElement | null>
  carregando: boolean
  onTentarDeNovo: () => void
}

export function ErroDoBloco({ erro, mensagem, destinoRef, carregando, onTentarDeNovo }: ErroDoBlocoProps) {
  const falhas = useContagemDeFalhas(carregando)

  return (
    <Alert role="alert" variant="destructive">
      <CircleAlert aria-hidden="true" />
      <div className="flex flex-col items-start gap-2">
        <p key={falhas} data-slot="mensagem">{mensagem ?? mensagemDoErro(erro)}</p>
        <BotaoTentarDeNovo variant="outline" size="sm" destinoRef={destinoRef} carregando={carregando} onTentarDeNovo={onTentarDeNovo} />
      </div>
    </Alert>
  )
}
