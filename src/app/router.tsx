import { createBrowserRouter, type RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { SimpleShell } from '@/components/layout/SimpleShell'
import { PerfilObrigatorio } from '@/features/contas/PerfilObrigatorio'
import { RotaProtegida } from '@/features/contas/RotaProtegida'
import { SemPerfil } from '@/features/contas/SemPerfil'
import { SomenteVisitante } from '@/features/contas/SomenteVisitante'
import { CadastroPage } from '@/pages/CadastroPage'
import { EmBrevePage } from '@/pages/EmBrevePage'
import { EntrarPage } from '@/pages/EntrarPage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { PerfilPage } from '@/pages/PerfilPage'
import { PerfilPublicoPage } from '@/pages/PerfilPublicoPage'

export const routes: RouteObject[] = [
  {
    element: <SomenteVisitante />,
    children: [{ element: <SimpleShell />, children: [{ path: '/entrar', element: <EntrarPage /> }] }],
  },
  {
    element: <RotaProtegida />,
    children: [
      {
        element: <SemPerfil />,
        children: [{ element: <SimpleShell />, children: [{ path: '/cadastro', element: <CadastroPage /> }] }],
      },
      {
        element: <PerfilObrigatorio />,
        children: [
          {
            element: <AppShell />,
            children: [
              { path: '/', element: <HomePage /> },
              { path: '/mapa', element: <EmBrevePage titulo="Meu mapa" /> },
              { path: '/nova-visita', element: <EmBrevePage titulo="Nova visita" /> },
              { path: '/ranking', element: <EmBrevePage titulo="Ranking" /> },
              { path: '/perfil', element: <PerfilPage /> },
              { path: '/u/:username', element: <PerfilPublicoPage /> },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
]

export const router = createBrowserRouter(routes)
