import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingScreen } from '@/components/layout/LoadingScreen'
import { destinoSeguro } from './destino'
import { ErroAoCarregarPerfil } from './ErroAoCarregarPerfil'
import { useMeuPerfil } from './hooks'

const destinoPadrao = '/perfil'

function destinoDepoisDoCadastro(estado: unknown) {
  const destino = destinoSeguro(estado, destinoPadrao)
  return destino === '/' ? destinoPadrao : destino
}

export function SemPerfil() {
  const meuPerfil = useMeuPerfil()
  const location = useLocation()

  if (meuPerfil.isPending) {
    return <LoadingScreen />
  }
  if (meuPerfil.isLoadingError) {
    return <ErroAoCarregarPerfil erro={meuPerfil.error} tentarDeNovo={() => void meuPerfil.refetch()} />
  }
  if (meuPerfil.data) {
    return <Navigate to={destinoDepoisDoCadastro(location.state)} replace />
  }
  return <Outlet />
}
