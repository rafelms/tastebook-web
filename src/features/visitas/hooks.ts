import { useQueryClient } from '@tanstack/react-query'
import { atualizarConsultas } from '@/lib/consultas'
import { desmarcarEnvio } from '@/lib/enviosSemConfirmacao'
import { chaveDoFeed } from '@/lib/feed'
import { chavesDoRestaurante } from '@/lib/restaurantes'
import { useMutationUnica } from '@/lib/useMutationUnica'
import { criarVisita, type NovaVisita } from './api'
import { ficouSemConfirmacao } from './erros'
import { encerrarRascunho } from './rascunho'

export const chavesVisitas = {
  doRestaurante: (id: string) => ['visitas', 'restaurante', id] as const,
}

type Envio = { visita: NovaVisita; envioId: string; rascunhoId: string }

export function usePublicarVisita() {
  const queryClient = useQueryClient()
  return useMutationUnica({
    mutationFn: ({ visita }: Envio) => criarVisita(visita),
    retry: false,
    onError: (erro, { envioId }) => {
      if (!ficouSemConfirmacao(erro)) {
        desmarcarEnvio(envioId)
      }
    },
    onSuccess: (_visita, { visita: { restaurantId }, rascunhoId }) => {
      encerrarRascunho(rascunhoId)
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
