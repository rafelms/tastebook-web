import { useInfiniteQuery, useQueryClient, type QueryKey } from '@tanstack/react-query'
import { ApiError } from '@/lib/apiError'
import { mantendoAPaginaComErro } from '@/lib/consultas'

type PaginaPorCursor<TItem> = {
  items?: TItem[]
  nextCursor?: string | null
}

export function useListaPorCursor<TItem>(
  chave: QueryKey,
  buscar: (cursor: string | undefined) => Promise<PaginaPorCursor<TItem>>,
  onRecomecar: () => void,
  opcoes?: { staleTime?: number; gcTime?: number; refetchOnWindowFocus?: boolean; refetchOnMount?: boolean; refetchOnReconnect?: (consulta: { state: { data: unknown } }) => boolean },
) {
  const queryClient = useQueryClient()
  const consulta = useInfiniteQuery({
    queryKey: chave,
    queryFn: ({ pageParam }) => buscar(pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (ultima) => ultima.nextCursor ?? undefined,
    retry: false,
    ...mantendoAPaginaComErro,
    ...opcoes,
  })

  async function carregarMais() {
    const resultado = await consulta.fetchNextPage()
    if (resultado.error instanceof ApiError && resultado.error.status === 400) {
      onRecomecar()
      await queryClient.resetQueries({ queryKey: chave, exact: true })
    }
  }

  return { ...consulta, itens: consulta.data?.pages.flatMap((pagina) => pagina.items ?? []) ?? [], carregarMais }
}
