import { useQueryClient } from '@tanstack/react-query'
import { atualizarConsultas } from '@/lib/consultas'
import { chaveDoFeed } from '@/lib/feed'
import { chavesDoRestaurante } from '@/lib/restaurantes'
import { useMutationUnica } from '@/lib/useMutationUnica'
import { criarVisita, type NovaVisita } from './api'

export const chavesVisitas = {
  doRestaurante: (id: string) => ['visitas', 'restaurante', id] as const,
}

export function usePublicarVisita() {
  const queryClient = useQueryClient()
  return useMutationUnica({
    mutationFn: criarVisita,
    retry: false,
    onSuccess: (_visita, { restaurantId }: NovaVisita) => {
      const chaves = [
        chavesDoRestaurante.detalhe(restaurantId),
        chavesDoRestaurante.pratos(restaurantId),
        chavesDoRestaurante.todasAsAvaliacoes,
        chavesDoRestaurante.buscas,
        chavesVisitas.doRestaurante(restaurantId),
      ]
      void queryClient.resetQueries({ queryKey: chaveDoFeed })
      for (const queryKey of chaves) {
        atualizarConsultas(queryClient, queryKey)
      }
    },
  })
}
