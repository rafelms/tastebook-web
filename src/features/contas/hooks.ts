import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { ApiError } from '@/lib/apiError'
import { useMutationUnica } from '@/lib/useMutationUnica'
import {
  buscarMeuPerfil,
  buscarPerfil,
  criarPerfil,
  editarPerfil,
  verificarUsuario,
  type PerfilProprio,
} from './api'
import { sair } from './authApi'

export const chavesContas = {
  me: ['contas', 'me'] as const,
  perfil: (username: string) => ['contas', 'perfil', username] as const,
  disponibilidade: (username: string) => ['contas', 'disponibilidade', username] as const,
}

export function repetirSoFalhaTemporaria(tentativas: number, erro: unknown) {
  const erroDoCliente = erro instanceof ApiError && erro.status < 500
  return !erroDoCliente && tentativas < 1
}

export function useMeuPerfil(habilitado = true) {
  return useQuery({ queryKey: chavesContas.me, queryFn: buscarMeuPerfil, retry: repetirSoFalhaTemporaria, enabled: habilitado })
}

export function usePerfil(username: string) {
  return useQuery({
    queryKey: chavesContas.perfil(username),
    queryFn: () => buscarPerfil(username),
    retry: repetirSoFalhaTemporaria,
  })
}

export function useDisponibilidadeUsuario(username: string, habilitado: boolean) {
  return useQuery({
    queryKey: chavesContas.disponibilidade(username),
    queryFn: () => verificarUsuario(username),
    enabled: habilitado,
    retry: false,
    staleTime: 10_000,
  })
}

function useGuardarPerfil() {
  const queryClient = useQueryClient()
  return (perfil: PerfilProprio) => {
    queryClient.setQueryData(chavesContas.me, perfil)
    if (perfil.username) {
      queryClient.setQueryData(chavesContas.perfil(perfil.username), perfil)
    }
  }
}

export function useAtualizarMeuPerfil() {
  const queryClient = useQueryClient()
  return useCallback(() => queryClient.invalidateQueries({ queryKey: chavesContas.me }), [queryClient])
}

export function useCriarPerfil() {
  const guardar = useGuardarPerfil()
  const queryClient = useQueryClient()
  return useMutationUnica({
    mutationFn: criarPerfil,
    onSuccess: guardar,
    onError: (erro) => {
      if (erro instanceof ApiError && erro.status === 409) {
        void queryClient.invalidateQueries({ queryKey: chavesContas.me })
      }
    },
  })
}

export function useEditarPerfil() {
  const guardar = useGuardarPerfil()
  return useMutationUnica({ mutationFn: editarPerfil, onSuccess: guardar })
}

export function useSair() {
  return useMutation({ mutationFn: sair })
}
