import { CircleAlert } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/apiError'

type ErroDoBlocoProps = {
  erro: unknown
  mensagem?: string
  onTentarDeNovo: () => void
}

export function ErroDoBloco({ erro, mensagem, onTentarDeNovo }: ErroDoBlocoProps) {
  return (
    <Alert role="alert" variant="destructive">
      <CircleAlert aria-hidden="true" />
      <div className="flex flex-col items-start gap-2">
        <p>{mensagem ?? mensagemDoErro(erro)}</p>
        <Button variant="outline" size="sm" onClick={onTentarDeNovo}>
          Tentar de novo
        </Button>
      </div>
    </Alert>
  )
}
