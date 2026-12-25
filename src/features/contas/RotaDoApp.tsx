import { IsRestoringProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Navigate, useLocation, useMatches } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { EstruturaNeutra } from '@/components/layout/EstruturaNeutra'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { CarregandoTela } from '@/components/ui/carregando-tela'
import { Skeleton } from '@/components/ui/skeleton'
import { temSessaoGuardada } from '@/lib/sessaoGuardada'
import { cn } from '@/lib/utils'
import { ErroAoCarregarPerfil } from './ErroAoCarregarPerfil'
import { useConferencia } from './useConferencia'

export type OpcoesDaRota = {
  semBarraInferior?: boolean
  esperarConferencia?: 'nova' | 'equipe' | 'formulario'
  somenteAdmin?: boolean
}

function EsperaDaTela({ tipo }: { tipo: NonNullable<OpcoesDaRota['esperarConferencia']> }) {
  if (tipo === 'formulario') {
    return (
      <>
        <TopoColorido>
          <div aria-hidden="true" className="topo-formulario mx-auto w-full max-w-[40rem]">
            <Skeleton className="h-full w-1/2" />
          </div>
        </TopoColorido>
        <CarregandoTela />
      </>
    )
  }
  return (
    <TopoColorido comVoltar={tipo === 'nova'}>
      {tipo === 'nova' && <span aria-hidden="true" data-voltar-fixo className="absolute block h-11 max-lg:hidden" />}
      <div className={cn('flex flex-col justify-center', tipo === 'nova' ? 'topo-nova' : 'topo-equipe')}>
        <CarregandoTela className="py-0" />
      </div>
    </TopoColorido>
  )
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
        {conferindo && opcoes.esperarConferencia ? <EsperaDaTela tipo={opcoes.esperarConferencia} /> : undefined}
      </AppShell>
    </IsRestoringProvider>
  )
}
