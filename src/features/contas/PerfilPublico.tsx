import { RotateCcw, UserRoundX } from 'lucide-react'
import { Link, Navigate } from 'react-router'
import { Button } from '@/components/ui/button'
import { ApiError, mensagemDoErro } from '@/lib/apiError'
import { useMeuPerfil, usePerfil } from './hooks'
import { PerfilCabecalho } from './PerfilCabecalho'
import { PerfilSkeleton } from './PerfilSkeleton'

function PerfilNaoEncontrado() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <UserRoundX aria-hidden="true" className="size-14 text-brand" />
      <h1 className="text-3xl font-bold tracking-tight">Perfil não encontrado</h1>
      <p className="text-muted-foreground">Confira se o @usuário está certo.</p>
      <Button asChild variant="outline">
        <Link to="/">Voltar para o início</Link>
      </Button>
    </div>
  )
}

export function PerfilPublico({ username }: { username: string }) {
  const meuPerfil = useMeuPerfil()
  const perfil = usePerfil(username)

  if (meuPerfil.data?.username && meuPerfil.data.username === username.toLowerCase()) {
    return <Navigate to="/perfil" replace />
  }
  if (perfil.isPending) {
    return <PerfilSkeleton />
  }
  if (perfil.isError) {
    const naoExiste = perfil.error instanceof ApiError && (perfil.error.status === 404 || perfil.error.status === 400)
    if (naoExiste) {
      return <PerfilNaoEncontrado />
    }
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Não deu para abrir o perfil</h1>
        <p role="alert" className="text-muted-foreground">
          {mensagemDoErro(perfil.error)}
        </p>
        <Button onClick={() => void perfil.refetch()}>
          <RotateCcw aria-hidden="true" />
          Tentar de novo
        </Button>
      </div>
    )
  }
  return (
    <div className="mx-auto w-full max-w-xl">
      <PerfilCabecalho perfil={perfil.data} />
    </div>
  )
}
