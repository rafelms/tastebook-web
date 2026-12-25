import { RotateCcw } from 'lucide-react'
import { TelaCheia } from '@/components/layout/TelaCheia'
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
    <TelaCheia
      semCasca
      alerta
      titulo="Não deu para abrir seu perfil"
      mensagem={
        <span key={falhas} data-slot="mensagem">
          {mensagemDoErro(erro)}
        </span>
      }
    >
      <BotaoTentarDeNovo variant="solido" carregando={carregando} onTentarDeNovo={tentarDeNovo} icone={<RotateCcw aria-hidden="true" />} />
      <Button variant="contornoNoTopo" onClick={() => sair.mutate()} disabled={sair.isPending}>
        Sair
      </Button>
    </TelaCheia>
  )
}
