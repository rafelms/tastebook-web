import { createBrowserRouter, type RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { EmBrevePage } from '@/pages/EmBrevePage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'

export const routes: RouteObject[] = [
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/mapa', element: <EmBrevePage titulo="Meu mapa" /> },
      { path: '/nova-visita', element: <EmBrevePage titulo="Nova visita" /> },
      { path: '/ranking', element: <EmBrevePage titulo="Ranking" /> },
      { path: '/perfil', element: <EmBrevePage titulo="Perfil" /> },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]

export const router = createBrowserRouter(routes)
