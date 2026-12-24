import { useLayoutEffect, useRef, type ComponentProps, type ReactNode, type RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/ui/spinner'
import { useEspera } from '@/lib/espera'

type BotaoTentarDeNovoProps = Pick<ComponentProps<typeof Button>, 'variant' | 'size'> & {
  carregando: boolean
  onTentarDeNovo: () => void
  destinoRef?: RefObject<HTMLElement | null>
  icone?: ReactNode
}

export function BotaoTentarDeNovo({ carregando, onTentarDeNovo, destinoRef, icone, ...props }: BotaoTentarDeNovoProps) {
  const botaoRef = useRef<HTMLButtonElement>(null)
  useEspera(carregando)

  useLayoutEffect(() => {
    const botao = botaoRef.current
    const destino = destinoRef
    return () => {
      if (document.activeElement === botao) {
        destino?.current?.focus()
      }
    }
  }, [destinoRef])

  return (
    <Button
      {...props}
      ref={botaoRef}
      type="button"
      aria-disabled={carregando || undefined}
      onClick={() => {
        if (!carregando) {
          onTentarDeNovo()
        }
      }}
    >
      {carregando ? <Spinner antes={icone} /> : icone}
      {carregando ? 'Tentando de novo…' : 'Tentar de novo'}
    </Button>
  )
}
