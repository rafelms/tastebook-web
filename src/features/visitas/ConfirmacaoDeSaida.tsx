import { useEffect, useRef, type RefObject } from 'react'
import type { Blocker } from 'react-router'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

type ConfirmacaoDeSaidaProps = {
  bloqueio: Blocker
  enviando: boolean
  focoAnteriorRef: RefObject<Element | null>
  errouComEleAbertoRef: RefObject<boolean>
  focarErro: () => boolean
  focarReserva: () => void
  aoSair: () => void
}

export function ConfirmacaoDeSaida({
  bloqueio,
  enviando,
  focoAnteriorRef,
  errouComEleAbertoRef,
  focarErro,
  focarReserva,
  aoSair,
}: ConfirmacaoDeSaidaProps) {
  const ultimoFocoRef = useRef<Element | null>(null)

  useEffect(() => {
    function guardar(evento: FocusEvent) {
      const alvo = evento.target
      if (alvo instanceof Element && !alvo.closest('[data-slot="alert-dialog-content"]')) {
        ultimoFocoRef.current = alvo
      }
    }
    document.addEventListener('focusin', guardar)
    return () => document.removeEventListener('focusin', guardar)
  }, [])

  function devolverFoco(evento: Event) {
    evento.preventDefault()
    const errou = errouComEleAbertoRef.current
    errouComEleAbertoRef.current = false
    if (errou && focarErro()) {
      return
    }
    const atual = focoAnteriorRef.current
    const anterior = atual && atual !== document.body ? atual : ultimoFocoRef.current
    if (anterior instanceof HTMLElement && anterior.isConnected && anterior !== document.body) {
      anterior.focus()
      if (document.activeElement === anterior) {
        return
      }
    }
    focarReserva()
  }

  return (
    <AlertDialog open={bloqueio.state === 'blocked'} onOpenChange={(aberto) => !aberto && bloqueio.reset?.()}>
      <AlertDialogContent onCloseAutoFocus={devolverFoco}>
        <AlertDialogTitle>{enviando ? 'Sair agora?' : 'Sair sem publicar?'}</AlertDialogTitle>
        <AlertDialogDescription>
          {enviando
            ? 'Sua visita está sendo publicada. Se você sair, ela pode ser publicada mesmo assim.'
            : 'O que você preencheu nesta visita será perdido.'}
        </AlertDialogDescription>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              aoSair()
              bloqueio.proceed?.()
            }}
          >
            Sair
          </Button>
          <AlertDialogCancel asChild>
            <Button type="button">{enviando ? 'Continuar aqui' : 'Continuar editando'}</Button>
          </AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
