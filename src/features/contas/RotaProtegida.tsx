import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingScreen } from '@/components/layout/LoadingScreen'
import { useAuth } from './authContext'

export function RotaProtegida() {
  const { status } = useAuth()
  const location = useLocation()

  if (status === 'carregando') {
    return <LoadingScreen />
  }
  if (status === 'visitante') {
    const from = `${location.pathname}${location.search}${location.hash}`
    return <Navigate to="/entrar" replace state={{ from }} />
  }
  return <Outlet />
}
