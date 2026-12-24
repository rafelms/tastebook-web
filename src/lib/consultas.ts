import type { QueryClient, QueryKey } from '@tanstack/react-query'

type Consulta = { state: { status: string; fetchMeta: { fetchMore?: { direction: string } } | null } }

function comErroNaProximaPagina({ state }: Consulta) {
  return state.status === 'error' && state.fetchMeta?.fetchMore?.direction === 'forward'
}

const semErroNaProximaPagina = (consulta: Consulta) => !comErroNaProximaPagina(consulta)

export const mantendoAPaginaComErro = {
  refetchOnMount: semErroNaProximaPagina,
  refetchOnReconnect: semErroNaProximaPagina,
  refetchOnWindowFocus: semErroNaProximaPagina,
}

export function atualizarConsultas(queryClient: QueryClient, queryKey: QueryKey) {
  void queryClient.resetQueries({ queryKey, predicate: comErroNaProximaPagina })
  void queryClient.invalidateQueries({ queryKey })
}
