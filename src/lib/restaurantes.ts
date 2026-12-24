import type { components } from '@/api/schema'
import { api } from '@/lib/api'
import { dadosOuErro } from '@/lib/apiError'

export type ResumoDoRestaurante = components['schemas']['RestaurantSummaryResponse']
export type DetalheDoRestaurante = components['schemas']['RestaurantDetailResponse']
export type Prato = components['schemas']['DishResponse']

export const maximoDoNomeDoRestaurante = 120

export const chavesDoRestaurante = {
  buscas: ['restaurantes', 'busca'] as const,
  busca: (termo: string) => ['restaurantes', 'busca', termo] as const,
  detalhe: (id: string) => ['restaurantes', 'detalhe', id] as const,
  pratos: (id: string) => ['restaurantes', 'pratos', id] as const,
  sugestoes: (id: string, termo: string) => ['restaurantes', 'pratos', id, 'sugestoes', termo] as const,
  todasAsAvaliacoes: ['restaurantes', 'avaliacoes'] as const,
  avaliacoes: (pratoId: string) => ['restaurantes', 'avaliacoes', pratoId] as const,
}

export async function buscarRestaurantes(q: string, page: number) {
  return dadosOuErro(await api.GET('/api/restaurants', { params: { query: { q, page, size: 20 } } }))
}

export async function buscarRestaurante(id: string) {
  return dadosOuErro(await api.GET('/api/restaurants/{id}', { params: { path: { id } } }))
}

export async function listarPratos(id: string, page: number, q?: string) {
  return dadosOuErro(await api.GET('/api/restaurants/{id}/dishes', { params: { path: { id }, query: { q, page, size: 20 } } }))
}

export function detalhesDoRestaurante(restaurante: Pick<ResumoDoRestaurante, 'cuisine' | 'neighborhood'>) {
  return [restaurante.cuisine?.name, restaurante.neighborhood].filter(Boolean).join(' · ')
}
