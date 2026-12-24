import { createBrowserRouter, type RouteObject } from 'react-router'
import { Raiz } from '@/app/Raiz'
import { RotaDeCadastro } from '@/features/contas/RotaDeCadastro'
import { RotaDoApp, type OpcoesDaRota } from '@/features/contas/RotaDoApp'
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

const esperarConferencia: OpcoesDaRota = { esperarConferencia: true }

export const routes: RouteObject[] = [
  {
    element: <Raiz />,
    children: [
      {
        element: <SomenteVisitante />,
        children: [{ path: '/entrar', element: <EntrarPage /> }],
      },
      {
        element: <RotaDeCadastro />,
        children: [{ path: '/cadastro', element: <CadastroPage /> }],
      },
      {
        element: <RotaDoApp naoAutorizado={<NotFoundPage />} />,
        children: [
          { path: '/', element: <HomePage /> },
          { path: '/mapa', element: <EmBrevePage titulo="Meu mapa" /> },
          { path: '/ranking', element: <EmBrevePage titulo="Ranking" /> },
          { path: '/perfil', element: <PerfilPage /> },
          { path: '/u/:username', element: <PerfilPublicoPage /> },
          { path: '/buscar', element: <BuscarPage /> },
          { path: '/r/:id', element: <RestaurantePage /> },
          { path: '/nova-visita', element: <NovaVisitaPage />, handle: { ...esperarConferencia, semBarraInferior: true } },
          {
            element: <EquipeLayout />,
            handle: { ...esperarConferencia, somenteAdmin: true },
            children: [
              { path: '/equipe/restaurantes', element: <RestaurantesPage /> },
              { path: '/equipe/restaurantes/novo', element: <NovoRestaurantePage /> },
              { path: '/equipe/restaurantes/:id', element: <EditarRestaurantePage /> },
            ],
          },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)
