import { QueryClient, type DefaultOptions } from '@tanstack/react-query'

export const opcoesPadrao = {
  queries: {
    staleTime: 30_000,
    retry: 1,
    networkMode: 'always',
    refetchOnReconnect: true,
  },
  mutations: {
    networkMode: 'always',
  },
} satisfies DefaultOptions

export const queryClient = new QueryClient({ defaultOptions: opcoesPadrao })
