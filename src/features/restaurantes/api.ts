import type { components } from '@/api/schema'
import { api } from '@/lib/api'
import { dadosOuErro } from '@/lib/apiError'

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

export type ResumoDoRestaurante = components['schemas']['RestaurantSummaryResponse']
export type DetalheDoRestaurante = components['schemas']['RestaurantDetailResponse']
export type Prato = components['schemas']['DishResponse']

export async function buscarRestaurantes(q: string, page: number) {
  return dadosOuErro(await api.GET('/api/restaurants', { params: { query: { q, page, size: 20 } } }))
}

export async function buscarRestaurante(id: string) {
  return dadosOuErro(await api.GET('/api/restaurants/{id}', { params: { path: { id } } }))
}

export async function listarPratos(id: string, page: number) {
  return dadosOuErro(await api.GET('/api/restaurants/{id}/dishes', { params: { path: { id }, query: { page, size: 20 } } }))
}

export async function listarAvaliacoes(id: string, cursor: string | undefined) {
  return dadosOuErro(await api.GET('/api/dishes/{id}/ratings', { params: { path: { id }, query: { cursor, size: 20 } } }))
}
