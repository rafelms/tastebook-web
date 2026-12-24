import { Outlet, ScrollRestoration } from 'react-router'

export function Raiz() {
  return (
    <>
      <Outlet />
      <ScrollRestoration />
    </>
  )
}
