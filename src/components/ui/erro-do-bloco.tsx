import { CircleAlert } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/apiError'

export function ErroDoBloco({ erro, onTentarDeNovo }: { erro: unknown; onTentarDeNovo: () => void }) {
  return (
    <Alert role="alert" variant="destructive">
      <CircleAlert aria-hidden="true" />
      <div className="flex flex-col items-start gap-2">
        <p>{mensagemDoErro(erro)}</p>
        <Button variant="outline" size="sm" onClick={onTentarDeNovo}>
          Tentar de novo
        </Button>
      </div>
    </Alert>
  )
}
