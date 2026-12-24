import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { useMeuPerfil } from './hooks'

export function SomenteAdmin({ naoAutorizado }: { naoAutorizado: ReactNode }) {
  const { data } = useMeuPerfil()
  return data?.admin === true ? <Outlet /> : naoAutorizado
}
