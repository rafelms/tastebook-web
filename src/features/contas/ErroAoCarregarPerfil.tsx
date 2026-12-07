import { RotateCcw } from 'lucide-react'
import { ErrorScreen } from '@/components/layout/ErrorScreen'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/apiError'
import { useSair } from './hooks'

type ErroAoCarregarPerfilProps = {
  erro: unknown
  tentarDeNovo: () => void
}

export function ErroAoCarregarPerfil({ erro, tentarDeNovo }: ErroAoCarregarPerfilProps) {
  const sair = useSair()
  return (
    <ErrorScreen titulo="Não deu para abrir seu perfil" mensagem={mensagemDoErro(erro)}>
      <Button onClick={tentarDeNovo}>
        <RotateCcw aria-hidden="true" />
        Tentar de novo
      </Button>
      <Button variant="outline" onClick={() => sair.mutate()} disabled={sair.isPending}>
        Sair
      </Button>
    </ErrorScreen>
  )
}
