import { IsRestoringProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Navigate, useLocation, useMatches } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { EstruturaNeutra } from '@/components/layout/EstruturaNeutra'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { CarregandoTela } from '@/components/ui/carregando-tela'
import { temSessaoGuardada } from '@/lib/sessaoGuardada'
import { ErroAoCarregarPerfil } from './ErroAoCarregarPerfil'
import { useConferencia } from './useConferencia'

export type OpcoesDaRota = {
  semBarraInferior?: boolean
  esperarConferencia?: boolean
  somenteAdmin?: boolean
}

export function RotaDoApp({ naoAutorizado }: { naoAutorizado: ReactNode }) {
  const { status, perfil, conferindo, erro, tentando, tentarDeNovo } = useConferencia()
  const location = useLocation()
  const opcoes: OpcoesDaRota = Object.assign({}, ...useMatches().map((rota) => rota.handle))
  const from = `${location.pathname}${location.search}${location.hash}`

  if (status === 'visitante') {
    return <Navigate to="/entrar" replace state={{ from }} />
  }
  if (erro) {
    return <ErroAoCarregarPerfil erro={erro} carregando={tentando} tentarDeNovo={tentarDeNovo} />
  }
  if (perfil === null) {
    return <Navigate to="/cadastro" replace state={{ from }} />
  }
  if (opcoes.somenteAdmin && perfil && perfil.admin !== true) {
    return naoAutorizado
  }
  if (status === 'carregando' && !temSessaoGuardada()) {
    return <EstruturaNeutra />
  }
  return (
    <IsRestoringProvider value={conferindo}>
      <AppShell semBarraInferior={opcoes.semBarraInferior}>
        {conferindo && opcoes.esperarConferencia ? (
          <TopoColorido>
            <CarregandoTela />
          </TopoColorido>
        ) : undefined}
      </AppShell>
    </IsRestoringProvider>
  )
}
