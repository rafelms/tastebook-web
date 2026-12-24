import { useInfiniteQuery, useQuery, useQueryClient, type InfiniteData } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { ApiError } from '@/lib/apiError'
import { mantendoAPaginaComErro } from '@/lib/consultas'
import { useMutationUnica } from '@/lib/useMutationUnica'
import {
  criarRestaurante,
  editarRestaurante,
  listarCozinhas,
  listarRestaurantes,
  type MudancasRestaurante,
  type NovoRestaurante,
  type PaginaDeRestaurantes,
  type Restaurante,
  type Situacao,
} from './api'
import { buscarRestaurante, buscarRestaurantes, chavesDoRestaurante, listarPratos } from '@/lib/restaurantes'

export const chavesRestaurantes = {
  listas: ['restaurantes', 'lista'] as const,
  lista: (busca: string, situacao: Situacao | undefined) => ['restaurantes', 'lista', busca, situacao ?? 'todos'] as const,
  cozinhas: ['restaurantes', 'cozinhas'] as const,
}

type Escrita =
  | { id?: undefined; dados: NovoRestaurante }
  | { id: string; dados: MudancasRestaurante }

function semPermissao(erro: unknown) {
  return erro instanceof ApiError && erro.status === 403
}

export function useListaDeRestaurantes(busca: string, situacao: Situacao | undefined, onSemPermissao: () => void) {
  const lista = useInfiniteQuery({
    queryKey: chavesRestaurantes.lista(busca, situacao),
    queryFn: ({ pageParam }) => listarRestaurantes(busca, situacao, pageParam),
    initialPageParam: 0,
    getNextPageParam: (ultima) => ((ultima.page ?? 0) + 1 < (ultima.totalPages ?? 0) ? (ultima.page ?? 0) + 1 : undefined),
    retry: false,
  })

  useEffect(() => {
    if (semPermissao(lista.error)) {
      onSemPermissao()
    }
  }, [lista.error, onSemPermissao])

  return lista
}

export function useRestauranteDaLista(id: string | undefined) {
  const queryClient = useQueryClient()
  const [restaurante] = useState(() =>
    queryClient
      .getQueryCache()
      .findAll({ queryKey: chavesRestaurantes.listas })
      .toSorted((a, b) => b.state.dataUpdatedAt - a.state.dataUpdatedAt)
      .flatMap((consulta) => (consulta.state.data as InfiniteData<PaginaDeRestaurantes> | undefined)?.pages ?? [])
      .flatMap((pagina) => pagina.items ?? [])
      .find((encontrado) => encontrado.id === id),
  )
  return restaurante
}

export function useCozinhas() {
  return useQuery({ queryKey: chavesRestaurantes.cozinhas, queryFn: listarCozinhas, retry: false, staleTime: 60 * 60_000 })
}

export function useSalvarRestaurante(onSemPermissao: () => void) {
  const queryClient = useQueryClient()

  function trocarNasListas(salvo: Restaurante) {
    queryClient.setQueriesData<InfiniteData<PaginaDeRestaurantes>>({ queryKey: chavesRestaurantes.listas }, (atual) =>
      atual && {
        ...atual,
        pages: atual.pages.map((pagina) => ({
          ...pagina,
          items: pagina.items?.map((item) => (item.id === salvo.id ? salvo : item)),
        })),
      },
    )
  }

  return useMutationUnica({
    mutationFn: (escrita: Escrita) =>
      escrita.id === undefined ? criarRestaurante(escrita.dados) : editarRestaurante(escrita.id, escrita.dados),
    onSuccess: (salvo) => {
      trocarNasListas(salvo)
      return queryClient.invalidateQueries({ queryKey: chavesRestaurantes.listas })
    },
    onError: (erro) => {
      if (semPermissao(erro)) {
        onSemPermissao()
      }
      if (erro instanceof ApiError && erro.status === 404) {
        void queryClient.invalidateQueries({ queryKey: chavesRestaurantes.listas })
      }
    },
  })
}

function proximaPagina(ultima: { page?: number; totalPages?: number }) {
  const seguinte = (ultima.page ?? 0) + 1
  return seguinte < (ultima.totalPages ?? 0) ? seguinte : undefined
}

export function useBuscaDeRestaurantes(termo: string, habilitada: boolean) {
  return useInfiniteQuery({
    queryKey: chavesDoRestaurante.busca(termo),
    queryFn: ({ pageParam }) => buscarRestaurantes(termo, pageParam),
    initialPageParam: 0,
    getNextPageParam: proximaPagina,
    enabled: habilitada,
    retry: false,
    ...mantendoAPaginaComErro,
  })
}

export function useRestaurante(id: string) {
  return useQuery({ queryKey: chavesDoRestaurante.detalhe(id), queryFn: () => buscarRestaurante(id), retry: false })
}

export function usePratos(id: string) {
  return useInfiniteQuery({
    queryKey: chavesDoRestaurante.pratos(id),
    queryFn: ({ pageParam }) => listarPratos(id, pageParam),
    initialPageParam: 0,
    getNextPageParam: proximaPagina,
    retry: false,
    ...mantendoAPaginaComErro,
  })
}
