import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingScreen } from '@/components/layout/LoadingScreen'
import { ErroAoCarregarPerfil } from './ErroAoCarregarPerfil'
import { useMeuPerfil } from './hooks'

export function PerfilObrigatorio() {
  const meuPerfil = useMeuPerfil()
  const location = useLocation()

  if (meuPerfil.isPending) {
    return <LoadingScreen />
  }
  if (meuPerfil.isLoadingError) {
    return <ErroAoCarregarPerfil erro={meuPerfil.error} tentarDeNovo={() => void meuPerfil.refetch()} />
  }
  if (meuPerfil.data === null) {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/cadastro" replace state={{ from }} />
  }
  return <Outlet />
}
