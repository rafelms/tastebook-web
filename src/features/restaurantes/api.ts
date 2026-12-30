import type { components } from '@/api/schema'
import { api } from '@/lib/api'
import { dadosOuErro } from '@/lib/apiError'
import { tamanhoDaPaginaDeCandidatos, type ItemDeImportacao, type SituacaoDoCandidato } from './candidatos'

export type Restaurante = components['schemas']['RestaurantResponse']
export type NovoRestaurante = components['schemas']['CreateRestaurantRequest']
export type MudancasRestaurante = components['schemas']['UpdateRestaurantRequest']
export type Situacao = NonNullable<Restaurante['status']>
export type PaginaDeRestaurantes = components['schemas']['PageResponseRestaurantResponse']

export const tamanhoDaPagina = 20

export async function listarRestaurantes(busca: string, situacao: Situacao | undefined, pagina: number) {
  return dadosOuErro(
    await api.GET('/api/admin/restaurants', {
      params: { query: { q: busca || undefined, status: situacao, page: pagina, size: tamanhoDaPagina } },
    }),
  )
}

export async function criarRestaurante(dados: NovoRestaurante) {
  return dadosOuErro(await api.POST('/api/admin/restaurants', { body: dados }))
}

export async function editarRestaurante(id: string, mudancas: MudancasRestaurante) {
  return dadosOuErro(await api.PATCH('/api/admin/restaurants/{id}', { params: { path: { id } }, body: mudancas }))
}

export async function listarCozinhas() {
  const pagina = dadosOuErro(await api.GET('/api/cuisines'))
  return pagina.items ?? []
}

export async function listarAvaliacoes(id: string, cursor: string | undefined) {
  return dadosOuErro(await api.GET('/api/dishes/{id}/ratings', { params: { path: { id }, query: { cursor, size: 20 } } }))
}

export type Candidato = components['schemas']['CandidateResponse']
export type FiltrosDosCandidatos = {
  q?: string
  status: SituacaoDoCandidato
  cuisineId?: number
  missingNeighborhood?: boolean
  missingPostalCode?: boolean
  page: number
}
export type PaginaDeCandidatos = components['schemas']['PageResponseCandidateResponse']
export type ResultadoDoLote = components['schemas']['CandidateBatchResponse']
export type CorrecaoDoCandidato = components['schemas']['CandidateEditRequest']
export type CorrecaoEmLote = components['schemas']['CandidateBatchEditRequest']

export async function listarCandidatos(filtros: FiltrosDosCandidatos) {
  return dadosOuErro(
    await api.GET('/api/admin/restaurant-candidates', {
      params: {
        query: {
          q: filtros.q || undefined,
          status: filtros.status,
          cuisineId: filtros.cuisineId,
          missingNeighborhood: filtros.missingNeighborhood || undefined,
          missingPostalCode: filtros.missingPostalCode || undefined,
          page: filtros.page,
          size: tamanhoDaPaginaDeCandidatos,
        },
      },
    }),
  )
}

export async function importarCandidatos(items: ItemDeImportacao[]) {
  return dadosOuErro(await api.POST('/api/admin/restaurant-candidates', { body: { items } }))
}

export async function corrigirCandidatosEmLote(dados: CorrecaoEmLote) {
  return dadosOuErro(await api.PATCH('/api/admin/restaurant-candidates', { body: dados }))
}

export async function corrigirCandidato(id: string, mudancas: CorrecaoDoCandidato) {
  return dadosOuErro(await api.PATCH('/api/admin/restaurant-candidates/{id}', { params: { path: { id } }, body: mudancas }))
}

export async function aprovarCandidatos(ids: string[]) {
  return dadosOuErro(await api.POST('/api/admin/restaurant-candidates/approve', { body: { ids } }))
}

export async function descartarCandidatos(ids: string[]) {
  return dadosOuErro(await api.POST('/api/admin/restaurant-candidates/discard', { body: { ids } }))
}

export async function restaurarCandidatos(ids: string[]) {
  return dadosOuErro(await api.POST('/api/admin/restaurant-candidates/restore', { body: { ids } }))
}
