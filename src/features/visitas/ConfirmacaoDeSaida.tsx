import type { Blocker } from 'react-router'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

export function ConfirmacaoDeSaida({ bloqueio }: { bloqueio: Blocker }) {
  return (
    <AlertDialog open={bloqueio.state === 'blocked'} onOpenChange={(aberto) => !aberto && bloqueio.reset?.()}>
      <AlertDialogContent>
        <AlertDialogTitle>Sair sem publicar?</AlertDialogTitle>
        <AlertDialogDescription>O que você preencheu nesta visita será perdido.</AlertDialogDescription>
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => bloqueio.proceed?.()}>
            Sair
          </Button>
          <AlertDialogCancel asChild>
            <Button type="button">Continuar editando</Button>
          </AlertDialogCancel>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
