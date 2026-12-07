import type { components } from '@/api/schema'
import { api } from '@/lib/api'
import { ApiError, lerProblemDetail } from '@/lib/apiError'

export type Perfil = components['schemas']['ProfileResponse']
export type Cidade = components['schemas']['CityResponse']
export type NovoPerfil = components['schemas']['CreateProfileRequest']
export type MudancasPerfil = components['schemas']['UpdateProfileRequest']

type Resposta<T> = { data?: T; error?: unknown; response: Response }

function dadosOuErro<T>({ data, error, response }: Resposta<T>): T {
  if (!response.ok || data === undefined) {
    throw new ApiError(response.status, lerProblemDetail(error))
  }
  return data
}

export async function buscarMeuPerfil(): Promise<Perfil | null> {
  const resposta = await api.GET('/api/me')
  if (resposta.response.status === 404) {
    return null
  }
  return dadosOuErro(resposta)
}

export async function criarPerfil(perfil: NovoPerfil): Promise<Perfil> {
  return dadosOuErro(await api.POST('/api/me', { body: perfil }))
}

export async function editarPerfil(mudancas: MudancasPerfil): Promise<Perfil> {
  return dadosOuErro(await api.PATCH('/api/me', { body: mudancas }))
}

export async function buscarPerfil(username: string): Promise<Perfil> {
  return dadosOuErro(await api.GET('/api/profiles/{username}', { params: { path: { username } } }))
}

export async function verificarUsuario(username: string): Promise<boolean> {
  const resposta = dadosOuErro(await api.GET('/api/profiles/username-availability', { params: { query: { username } } }))
  return resposta.available === true
}

export const tamanhoBuscaCidades = 10

export async function buscarCidades(termo: string): Promise<Cidade[]> {
  const pagina = dadosOuErro(await api.GET('/api/cities', { params: { query: { q: termo, size: tamanhoBuscaCidades } } }))
  return pagina.items ?? []
}
