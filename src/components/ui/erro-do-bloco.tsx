import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useLayoutEffect, useRef, type RefObject } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { mensagemDoErro } from '@/lib/apiError'

type ErroDoBlocoProps = {
  erro: unknown
  mensagem?: string
  destinoRef: RefObject<HTMLElement | null>
  carregando: boolean
  onTentarDeNovo: () => void
}

export function ErroDoBloco({ erro, mensagem, destinoRef, carregando, onTentarDeNovo }: ErroDoBlocoProps) {
  const botaoRef = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const botao = botaoRef.current
    const destino = destinoRef
    return () => {
      if (document.activeElement === botao) {
        destino.current?.focus()
      }
    }
  }, [destinoRef])

  return (
    <Alert role="alert" variant="destructive">
      <CircleAlert aria-hidden="true" />
      <div className="flex flex-col items-start gap-2">
        <p>{mensagem ?? mensagemDoErro(erro)}</p>
        <Button
          ref={botaoRef}
          type="button"
          variant="outline"
          size="sm"
          aria-disabled={carregando || undefined}
          onClick={() => {
            if (!carregando) {
              onTentarDeNovo()
            }
          }}
        >
          {carregando && <LoaderCircle aria-hidden="true" className="animate-spin" />}
          {carregando ? 'Tentando de novo…' : 'Tentar de novo'}
        </Button>
      </div>
    </Alert>
  )
}
