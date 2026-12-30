import { useInfiniteQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useEffect } from 'react'
import { ApiError } from '@/lib/apiError'
import { chavesDoRestaurante } from '@/lib/restaurantes'
import { useMutationUnica } from '@/lib/useMutationUnica'
import { chavesRestaurantes } from './hooks'
import {
  aprovarCandidatos,
  corrigirCandidato,
  corrigirCandidatosEmLote,
  descartarCandidatos,
  listarCandidatos,
  restaurarCandidatos,
  type CorrecaoDoCandidato,
  type CorrecaoEmLote,
  type FiltrosDosCandidatos,
  type Candidato,
  type PaginaDeCandidatos,
  type ResultadoDoLote,
} from './api'

export const chavesCandidatos = {
  listas: ['candidatos', 'lista'] as const,
  lista: (filtros: Omit<FiltrosDosCandidatos, 'page'>) =>
    ['candidatos', 'lista', filtros.status, filtros.q ?? '', filtros.cuisineId ?? 'todos', filtros.missingNeighborhood === true, filtros.missingPostalCode === true] as const,
}

export type AcaoEmLote = 'aprovar' | 'descartar' | 'restaurar'

function semPermissao(erro: unknown) {
  return erro instanceof ApiError && erro.status === 403
}

export function useListaDeCandidatos(filtros: Omit<FiltrosDosCandidatos, 'page'>, onSemPermissao: () => void) {
  const lista = useInfiniteQuery({
    queryKey: chavesCandidatos.lista(filtros),
    queryFn: ({ pageParam }) => listarCandidatos({ ...filtros, page: pageParam }),
    initialPageParam: 0,
    getNextPageParam: (ultima: PaginaDeCandidatos) => ((ultima.page ?? 0) + 1 < (ultima.totalPages ?? 0) ? (ultima.page ?? 0) + 1 : undefined),
    retry: false,
  })

  useEffect(() => {
    if (semPermissao(lista.error)) {
      onSemPermissao()
    }
  }, [lista.error, onSemPermissao])

  return lista
}

export function useInvalidarCandidatos() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: chavesCandidatos.listas })
}

export function useAcaoEmCandidatos(onSemPermissao: () => void) {
  const queryClient = useQueryClient()

  return useMutationUnica({
    mutationFn: ({ acao, ids }: { acao: AcaoEmLote; ids: string[] }) => {
      if (acao === 'aprovar') {
        return aprovarCandidatos(ids)
      }
      return acao === 'descartar' ? descartarCandidatos(ids) : restaurarCandidatos(ids)
    },
    onSuccess: (_resultado, { acao }) => {
      void queryClient.invalidateQueries({ queryKey: chavesCandidatos.listas })
      if (acao === 'aprovar') {
        void queryClient.invalidateQueries({ queryKey: chavesRestaurantes.listas })
        void queryClient.invalidateQueries({ queryKey: chavesDoRestaurante.buscas })
      }
    },
    onError: (erro) => {
      if (semPermissao(erro)) {
        onSemPermissao()
      }
      if (erro instanceof ApiError && erro.status === 409) {
        void queryClient.invalidateQueries({ queryKey: chavesCandidatos.listas })
      }
    },
  })
}

type CorrecaoPedida = { tipo: 'lote'; dados: CorrecaoEmLote } | { tipo: 'um'; id: string; dados: CorrecaoDoCandidato }

export type ResultadoDaCorrecao = { tipo: 'lote'; resultado: ResultadoDoLote } | { tipo: 'um'; candidato: Candidato }

export function useCorrigirCandidatos(onSemPermissao: () => void) {
  const queryClient = useQueryClient()

  return useMutationUnica({
    mutationFn: async (pedido: CorrecaoPedida): Promise<ResultadoDaCorrecao> =>
      pedido.tipo === 'lote'
        ? { tipo: 'lote', resultado: await corrigirCandidatosEmLote(pedido.dados) }
        : { tipo: 'um', candidato: await corrigirCandidato(pedido.id, pedido.dados) },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chavesCandidatos.listas }),
    onError: (erro) => {
      if (semPermissao(erro)) {
        onSemPermissao()
      }
      if (erro instanceof ApiError && (erro.status === 404 || erro.status === 409)) {
        void queryClient.invalidateQueries({ queryKey: chavesCandidatos.listas })
      }
    },
  })
}

export function candidatosDasPaginas(dados: InfiniteData<PaginaDeCandidatos> | undefined) {
  return dados?.pages.flatMap((pagina) => pagina.items ?? []) ?? []
}
