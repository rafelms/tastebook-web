import { RotateCcw, UserRoundX } from 'lucide-react'
import { useEffect, useRef, type RefObject } from 'react'
import { Link, Navigate } from 'react-router'
import { BotaoTentarDeNovo } from '@/components/ui/botao-tentar-de-novo'
import { Button } from '@/components/ui/button'
import { ApiError, mensagemDoErro } from '@/lib/apiError'
import { focarConteudo, focoContinuaEm } from '@/lib/foco'
import { useErroDoBloco } from '@/lib/useErroDoBloco'
import { useMeuPerfil, usePerfil } from './hooks'
import { PerfilCabecalho } from './PerfilCabecalho'
import { PerfilSkeleton } from './PerfilSkeleton'
import { useContagemDeFalhas } from '@/lib/useContagemDeFalhas'

function PerfilNaoEncontrado({ tituloRef }: { tituloRef: RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <UserRoundX aria-hidden="true" className="size-14 text-brand" />
      <h1 ref={tituloRef} tabIndex={-1} className="text-3xl font-bold tracking-tight">
        Perfil não encontrado
      </h1>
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
  const ultimoErro = useErroDoBloco(perfil)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const tentouDeNovoRef = useRef(false)
  const falhas = useContagemDeFalhas(perfil.isFetching)
  const naoExiste = perfil.error instanceof ApiError && (perfil.error.status === 404 || perfil.error.status === 400)

  useEffect(() => {
    if (tentouDeNovoRef.current && (perfil.data || naoExiste)) {
      tentouDeNovoRef.current = false
      if (!tituloRef.current) {
        focarConteudo()
      } else if (focoContinuaEm(null)) {
        tituloRef.current.focus()
      }
    }
  }, [perfil.data, naoExiste])

  if (meuPerfil.data?.username && meuPerfil.data.username === username.toLowerCase()) {
    return <Navigate to="/perfil" replace />
  }
  if (naoExiste) {
    return <PerfilNaoEncontrado tituloRef={tituloRef} />
  }
  if (perfil.data) {
    return (
      <div className="mx-auto w-full max-w-xl">
        <PerfilCabecalho perfil={perfil.data} />
      </div>
    )
  }
  if (ultimoErro) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <h1 className="text-3xl font-bold tracking-tight">Não deu para abrir o perfil</h1>
        <p role="alert" className="text-muted-foreground">
          <span key={falhas} data-slot="mensagem">
            {mensagemDoErro(ultimoErro)}
          </span>
        </p>
        <BotaoTentarDeNovo
          carregando={perfil.isFetching}
          icone={<RotateCcw aria-hidden="true" />}
          onTentarDeNovo={() => {
            tentouDeNovoRef.current = true
            void perfil.refetch()
          }}
        />
      </div>
    )
  }
  return <PerfilSkeleton />
}
