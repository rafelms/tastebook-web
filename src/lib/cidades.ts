import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { components } from '@/api/schema'
import { api } from '@/lib/api'
import { dadosOuErro, mensagemDoErro } from '@/lib/apiError'
import { normalizarTexto } from '@/lib/texto'
import { useDebouncedValue } from '@/lib/useDebouncedValue'

export type Cidade = components['schemas']['CityResponse']

export const tamanhoBuscaCidades = 10
export const minimoDeLetras = 2
export const maximoDeLetras = 60

export async function buscarCidades(termo: string): Promise<Cidade[]> {
  const pagina = dadosOuErro(await api.GET('/api/cities', { params: { query: { q: termo, size: tamanhoBuscaCidades } } }))
  return pagina.items ?? []
}

export function nomeDaCidade(cidade: Cidade) {
  return [cidade.name, cidade.state].filter(Boolean).join(', ')
}

function textoDoStatus(buscando: boolean, erro: unknown, total: number) {
  if (erro) {
    return mensagemDoErro(erro)
  }
  if (buscando && total === 0) {
    return 'Buscando cidades…'
  }
  if (total === 0) {
    return 'Nenhuma cidade encontrada. Confira o nome.'
  }
  return total === 1 ? '1 cidade encontrada.' : `${total} cidades encontradas.`
}

export function useCampoCidade(inicial: Cidade | null = null, aoMudar?: () => void) {
  const [cidade, setCidade] = useState<Cidade | null>(inicial)
  const [texto, setTexto] = useState(inicial ? nomeDaCidade(inicial) : '')
  const termo = useDebouncedValue(texto.trim(), 300)
  const podeBuscar = cidade === null && termo.length >= minimoDeLetras
  const busca = useQuery({
    queryKey: ['cidades', termo],
    queryFn: () => buscarCidades(termo),
    enabled: podeBuscar,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 5 * 60_000,
  })
  const encontradas = podeBuscar ? (busca.data ?? []) : []

  function escolher(nova: Cidade | null) {
    setCidade(nova)
    setTexto(nova ? nomeDaCidade(nova) : '')
    aoMudar?.()
  }

  return {
    cidade,
    pendente: cidade === null && texto.trim() !== '',
    combobox: {
      texto,
      opcoes: encontradas.map((encontrada) => ({ id: encontrada.id ?? 0, rotulo: nomeDaCidade(encontrada) })),
      podeMostrar: podeBuscar,
      status: textoDoStatus(busca.isFetching, busca.error, encontradas.length),
      onTexto(novoTexto: string) {
        setCidade(null)
        setTexto(normalizarTexto(novoTexto))
        aoMudar?.()
      },
      onEscolher(indice: number) {
        escolher(encontradas[indice] ?? null)
      },
      onLimpar() {
        escolher(null)
      },
    },
  }
}
