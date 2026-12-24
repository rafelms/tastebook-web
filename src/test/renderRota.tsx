import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { createMemoryRouter, RouterProvider, type InitialEntry } from 'react-router'
import { opcoesPadrao } from '@/app/queryClient'
import { routes } from '@/app/router'
import { AuthProvider } from '@/features/contas/AuthProvider'

export function renderRota(caminho: InitialEntry) {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { ...opcoesPadrao.queries, retry: false },
      mutations: { ...opcoesPadrao.mutations, retry: false },
    },
  })
  const router = createMemoryRouter(routes, { initialEntries: [caminho] })
  render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )
  return { router, queryClient }
}
