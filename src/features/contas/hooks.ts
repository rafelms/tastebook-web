import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ApiError } from '@/lib/apiError'
import {
  buscarCidades,
  buscarMeuPerfil,
  buscarPerfil,
  criarPerfil,
  editarPerfil,
  verificarUsuario,
  type Perfil,
} from './api'
import { sair } from './authApi'

export const chavesContas = {
  me: ['contas', 'me'] as const,
  perfil: (username: string) => ['contas', 'perfil', username] as const,
  disponibilidade: (username: string) => ['contas', 'disponibilidade', username] as const,
  cidades: (termo: string) => ['contas', 'cidades', termo] as const,
}

export function repetirSoFalhaTemporaria(tentativas: number, erro: unknown) {
  const erroDoCliente = erro instanceof ApiError && erro.status < 500
  return !erroDoCliente && tentativas < 1
}

export function useMeuPerfil() {
  return useQuery({ queryKey: chavesContas.me, queryFn: buscarMeuPerfil, retry: repetirSoFalhaTemporaria })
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

export function useBuscarCidades(termo: string, habilitado: boolean) {
  return useQuery({
    queryKey: chavesContas.cidades(termo),
    queryFn: () => buscarCidades(termo),
    enabled: habilitado,
    placeholderData: keepPreviousData,
    retry: false,
    staleTime: 5 * 60_000,
  })
}

function useGuardarPerfil() {
  const queryClient = useQueryClient()
  return (perfil: Perfil) => {
    queryClient.setQueryData(chavesContas.me, perfil)
    if (perfil.username) {
      queryClient.setQueryData(chavesContas.perfil(perfil.username), perfil)
    }
  }
}

export function useCriarPerfil() {
  const guardar = useGuardarPerfil()
  const queryClient = useQueryClient()
  return useMutation({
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
  return useMutation({ mutationFn: editarPerfil, onSuccess: guardar })
}

export function useSair() {
  return useMutation({ mutationFn: sair })
}
