import { Navigate, useLocation } from 'react-router'
import { EstruturaNeutra } from '@/components/layout/EstruturaNeutra'
import { SimpleShell } from '@/components/layout/SimpleShell'
import { CarregandoTela } from '@/components/ui/carregando-tela'
import { temSessaoGuardada } from '@/lib/sessaoGuardada'
import { destinoSeguro } from './destino'
import { ErroAoCarregarPerfil } from './ErroAoCarregarPerfil'
import { useConferencia } from './useConferencia'

const destinoPadrao = '/perfil'

function destinoDepoisDoCadastro(estado: unknown) {
  const destino = destinoSeguro(estado, destinoPadrao)
  return destino === '/' ? destinoPadrao : destino
}

export function RotaDeCadastro() {
  const { status, perfil, conferindo, erro, tentando, tentarDeNovo } = useConferencia()
  const location = useLocation()

  if (status === 'visitante') {
    return <Navigate to="/entrar" replace state={{ from: `${location.pathname}${location.search}${location.hash}` }} />
  }
  if (erro) {
    return <ErroAoCarregarPerfil erro={erro} carregando={tentando} tentarDeNovo={tentarDeNovo} />
  }
  if (perfil) {
    return <Navigate to={destinoDepoisDoCadastro(location.state)} replace />
  }
  if (status === 'carregando' && !temSessaoGuardada()) {
    return <EstruturaNeutra larga />
  }
  return (
    <SimpleShell larga reservada={conferindo}>
      {conferindo ? <CarregandoTela /> : undefined}
    </SimpleShell>
  )
}
