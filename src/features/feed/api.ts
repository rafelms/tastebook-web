import type { components } from '@/api/schema'
import { api } from '@/lib/api'
import { dadosOuErro } from '@/lib/apiError'

export type ItemDoFeed = components['schemas']['FeedItemResponse']

export async function listarFeed(cursor: string | undefined) {
  return dadosOuErro(await api.GET('/api/feed', { params: { query: { cursor, size: 20 } } }))
}
