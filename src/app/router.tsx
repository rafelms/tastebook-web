import { createBrowserRouter, type RouteObject } from 'react-router'
import { AppShell } from '@/components/layout/AppShell'
import { SimpleShell } from '@/components/layout/SimpleShell'
import { Raiz } from '@/app/Raiz'
import { PerfilObrigatorio } from '@/features/contas/PerfilObrigatorio'
import { RotaProtegida } from '@/features/contas/RotaProtegida'
import { SemPerfil } from '@/features/contas/SemPerfil'
import { SomenteAdmin } from '@/features/contas/SomenteAdmin'
import { SomenteVisitante } from '@/features/contas/SomenteVisitante'
import { BuscarPage } from '@/pages/BuscarPage'
import { CadastroPage } from '@/pages/CadastroPage'
import { EmBrevePage } from '@/pages/EmBrevePage'
import { EquipeLayout } from '@/pages/EquipeLayout'
import { EntrarPage } from '@/pages/EntrarPage'
import { HomePage } from '@/pages/HomePage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { NovaVisitaPage } from '@/pages/NovaVisitaPage'
import { PerfilPage } from '@/pages/PerfilPage'
import { PerfilPublicoPage } from '@/pages/PerfilPublicoPage'
import { RestaurantePage } from '@/pages/RestaurantePage'
import { EditarRestaurantePage, NovoRestaurantePage } from '@/pages/RestauranteFormPage'
import { RestaurantesPage } from '@/pages/RestaurantesPage'

export const routes: RouteObject[] = [
  {
    element: <Raiz />,
    children: [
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
                  { path: '/ranking', element: <EmBrevePage titulo="Ranking" /> },
                  { path: '/perfil', element: <PerfilPage /> },
                  { path: '/u/:username', element: <PerfilPublicoPage /> },
                  { path: '/buscar', element: <BuscarPage /> },
                  { path: '/r/:id', element: <RestaurantePage /> },
                ],
              },
              {
                element: <AppShell semBarraInferior />,
                children: [{ path: '/nova-visita', element: <NovaVisitaPage /> }],
              },
              {
                element: <SomenteAdmin naoAutorizado={<NotFoundPage />} />,
                children: [
                  {
                    element: <AppShell />,
                    children: [
                      {
                        element: <EquipeLayout />,
                        children: [
                          { path: '/equipe/restaurantes', element: <RestaurantesPage /> },
                          { path: '/equipe/restaurantes/novo', element: <NovoRestaurantePage /> },
                          { path: '/equipe/restaurantes/:id', element: <EditarRestaurantePage /> },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
