import type { components } from '@/api/schema'
import { api } from '@/lib/api'
import { dadosOuErro } from '@/lib/apiError'

export type Visita = components['schemas']['VisitResponse']

export async function listarVisitasDoRestaurante(id: string, cursor: string | undefined) {
  return dadosOuErro(await api.GET('/api/restaurants/{id}/visits', { params: { path: { id }, query: { cursor, size: 20 } } }))
}

export type NovaVisita = components['schemas']['CreateVisitRequest']

export async function criarVisita(visita: NovaVisita) {
  return dadosOuErro(await api.POST('/api/visits', { body: visita }))
}
