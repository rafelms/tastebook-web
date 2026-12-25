import { RotateCcw } from 'lucide-react'
import { useEffect, useRef, type RefObject } from 'react'
import { Link, Navigate } from 'react-router'
import { TelaCheia } from '@/components/layout/TelaCheia'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { tomDoAvatar } from '@/components/ui/avatar-cores'
import { BotaoTentarDeNovo } from '@/components/ui/botao-tentar-de-novo'
import { Button } from '@/components/ui/button'
import { ApiError, mensagemDoErro } from '@/lib/apiError'
import { focarConteudo, focoContinuaEm } from '@/lib/foco'
import { useErroDoBloco } from '@/lib/useErroDoBloco'
import { cn } from '@/lib/utils'
import { coluna, formaDoPerfil } from './formato'
import { useMeuPerfil, usePerfil } from './hooks'
import { PerfilCabecalho } from './PerfilCabecalho'
import { PerfilSkeleton } from './PerfilSkeleton'
import { useContagemDeFalhas } from '@/lib/useContagemDeFalhas'

function PerfilNaoEncontrado({ tituloRef }: { tituloRef: RefObject<HTMLHeadingElement | null> }) {
  return (
    <TelaCheia titulo="Perfil não encontrado" tituloRef={tituloRef} mensagem="Confira se o @usuário está certo.">
      <Button asChild variant="solido" className="min-h-13.5">
        <Link to="/">Voltar para o início</Link>
      </Button>
    </TelaCheia>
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
    const nome = perfil.data.displayName ?? perfil.data.username ?? ''
    return (
      <TopoColorido tom={tomDoAvatar(nome, perfil.data.avatarColor)} classeDaForma={formaDoPerfil}>
        <div className={cn(coluna, 'lg:pt-6')}>
          <PerfilCabecalho perfil={perfil.data} />
        </div>
      </TopoColorido>
    )
  }
  if (ultimoErro) {
    return (
      <TelaCheia
        alerta
        titulo="Não deu para abrir o perfil"
        mensagem={
          <span key={falhas} data-slot="mensagem">
            {mensagemDoErro(ultimoErro)}
          </span>
        }
      >
        <BotaoTentarDeNovo
          variant="solido"
          carregando={perfil.isFetching}
          icone={<RotateCcw aria-hidden="true" />}
          onTentarDeNovo={() => {
            tentouDeNovoRef.current = true
            void perfil.refetch()
          }}
        />
      </TelaCheia>
    )
  }
  return <PerfilSkeleton />
}
