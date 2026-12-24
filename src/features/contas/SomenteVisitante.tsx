import { useEffect, useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { EstruturaNeutra } from '@/components/layout/EstruturaNeutra'
import { SimpleShell } from '@/components/layout/SimpleShell'
import { CarregandoTela } from '@/components/ui/carregando-tela'
import { useEspera } from '@/lib/espera'
import { temSessaoGuardada } from '@/lib/sessaoGuardada'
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
  useEspera(status !== 'visitante', true)

  if (status === 'logado') {
    return <IrParaODestino />
  }
  if (status === 'carregando' && !temSessaoGuardada()) {
    return <EstruturaNeutra />
  }
  return <SimpleShell>{status === 'carregando' ? <CarregandoTela /> : undefined}</SimpleShell>
}
