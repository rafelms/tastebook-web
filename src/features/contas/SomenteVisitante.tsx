import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingScreen } from '@/components/layout/LoadingScreen'
import { useAuth } from './authContext'
import { destinoSeguro } from './destino'

export function SomenteVisitante() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'carregando') {
    return <LoadingScreen />
  }
  if (status === 'logado') {
    return <Navigate to={destinoSeguro(location.state, '/')} replace state={location.state} />
  }
  return <Outlet />
}
