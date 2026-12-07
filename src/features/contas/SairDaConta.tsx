import { CircleAlert } from 'lucide-react'
import { Alert } from '@/components/ui/alert'
import { mensagemDoErroDeLogin } from './authApi'
import { useSair } from './hooks'

export function SairDaConta() {
  const sair = useSair()
  return (
    <div className="flex flex-col gap-3">
      <p className="flex flex-wrap items-center justify-center gap-1 text-center text-muted-foreground">
        Entrou com a conta errada?
        <button
          type="button"
          onClick={() => sair.mutate()}
          disabled={sair.isPending}
          className="min-h-11 cursor-pointer rounded-full px-2 font-semibold text-brand-text underline-offset-4 hover:underline disabled:opacity-50"
        >
          {sair.isPending ? 'Saindo…' : 'Sair'}
        </button>
      </p>
      {sair.isError && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" />
          <p>{mensagemDoErroDeLogin(sair.error)}</p>
        </Alert>
      )}
    </div>
  )
}
