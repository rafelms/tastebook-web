import { RotateCcw } from 'lucide-react'
import { ErrorScreen } from '@/components/layout/ErrorScreen'
import { BotaoTentarDeNovo } from '@/components/ui/botao-tentar-de-novo'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/apiError'
import { useSair } from './hooks'
import { useContagemDeFalhas } from '@/lib/useContagemDeFalhas'

type ErroAoCarregarPerfilProps = {
  erro: unknown
  carregando: boolean
  tentarDeNovo: () => void
}

export function ErroAoCarregarPerfil({ erro, carregando, tentarDeNovo }: ErroAoCarregarPerfilProps) {
  const sair = useSair()
  const falhas = useContagemDeFalhas(carregando)
  return (
    <ErrorScreen
      titulo="Não deu para abrir seu perfil"
      mensagem={
        <span key={falhas} data-slot="mensagem">
          {mensagemDoErro(erro)}
        </span>
      }
    >
      <BotaoTentarDeNovo carregando={carregando} onTentarDeNovo={tentarDeNovo} icone={<RotateCcw aria-hidden="true" />} />
      <Button variant="outline" onClick={() => sair.mutate()} disabled={sair.isPending}>
        Sair
      </Button>
    </ErrorScreen>
  )
}
