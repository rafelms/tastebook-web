import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { LoadingScreen } from '@/components/layout/LoadingScreen'
import { useAuth } from './authContext'
import { destinoAposLogin, esquecerDestino } from './destino'

function IrParaODestino() {
  const location = useLocation()
  const [destino] = useState(() => destinoAposLogin(location.state, '/'))

  useEffect(() => {
    esquecerDestino()
  }, [])

  return <Navigate to={destino} replace state={location.state} />
}

export function SomenteVisitante() {
  const { status } = useAuth()

  if (status === 'carregando') {
    return <LoadingScreen />
  }
  if (status === 'logado') {
    return <IrParaODestino />
  }
  return <Outlet />
}
