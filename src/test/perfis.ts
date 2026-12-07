import type { Perfil } from '@/features/contas/api'

export const palmas = { id: 1721000, name: 'Palmas', state: 'TO' }
export const portoNacional = { id: 1718204, name: 'Porto Nacional', state: 'TO' }

export const perfilDaAna: Perfil = {
  username: 'ana.silva',
  displayName: 'Ana Silva',
  city: palmas,
  avatarColor: 3,
  followersCount: 12,
  followingCount: 1,
}

export const perfilDoBruno: Perfil = {
  username: 'bruno',
  displayName: 'Bruno Costa',
  avatarColor: 5,
  followersCount: 1,
  followingCount: 0,
}

export const naoEncontrado = { status: 404, body: { title: 'Recurso não encontrado', status: 404, detail: 'Perfil ainda não cadastrado' } }
