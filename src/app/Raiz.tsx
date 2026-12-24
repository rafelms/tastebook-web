import { Outlet, ScrollRestoration } from 'react-router'
import { EsperaLonga } from '@/components/layout/EsperaLonga'

export function Raiz() {
  return (
    <EsperaLonga>
      <Outlet />
      <ScrollRestoration />
    </EsperaLonga>
  )
}
