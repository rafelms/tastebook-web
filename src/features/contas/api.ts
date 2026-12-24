import type { components } from '@/api/schema'
import { api } from '@/lib/api'
import { dadosOuErro } from '@/lib/apiError'

export type Perfil = components['schemas']['ProfileResponse']
export type PerfilProprio = components['schemas']['MyProfileResponse']
export type NovoPerfil = components['schemas']['CreateProfileRequest']
export type MudancasPerfil = components['schemas']['UpdateProfileRequest']

export async function buscarMeuPerfil(): Promise<PerfilProprio | null> {
  const resposta = await api.GET('/api/me')
  if (resposta.response.status === 404) {
    return null
  }
  return dadosOuErro(resposta)
}

export async function criarPerfil(perfil: NovoPerfil): Promise<PerfilProprio> {
  return dadosOuErro(await api.POST('/api/me', { body: perfil }))
}

export async function editarPerfil(mudancas: MudancasPerfil): Promise<PerfilProprio> {
  return dadosOuErro(await api.PATCH('/api/me', { body: mudancas }))
}

export async function buscarPerfil(username: string): Promise<Perfil> {
  return dadosOuErro(await api.GET('/api/profiles/{username}', { params: { path: { username } } }))
}

export async function verificarUsuario(username: string): Promise<boolean> {
  const resposta = dadosOuErro(await api.GET('/api/profiles/username-availability', { params: { query: { username } } }))
  return resposta.available === true
}
