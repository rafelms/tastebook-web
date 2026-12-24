import { useMutation, type DefaultError, type UseMutationOptions } from '@tanstack/react-query'
import { useRef } from 'react'

export function useMutationUnica<TDados = unknown, TVariaveis = void>(
  opcoes: UseMutationOptions<TDados, DefaultError, TVariaveis>,
) {
  const enviando = useRef(false)
  const mutacao = useMutation({
    ...opcoes,
    onSettled: (...argumentos) => {
      enviando.current = false
      return opcoes.onSettled?.(...argumentos)
    },
  })

  const mutate = (...argumentos: Parameters<typeof mutacao.mutate>) => {
    if (enviando.current) {
      return
    }
    enviando.current = true
    mutacao.mutate(...argumentos)
  }

  return { ...mutacao, mutate }
}
