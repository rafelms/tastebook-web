import { useEffect, type RefObject } from 'react'

export function focoContinuaEm(elemento: HTMLElement | null) {
  return document.activeElement === elemento || document.activeElement === document.body
}

export function useManterVisivel(ref: RefObject<HTMLElement | null>, ativo: boolean, ocorrencia: unknown) {
  useEffect(() => {
    if (ativo && focoContinuaEm(ref.current)) {
      ref.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [ref, ativo, ocorrencia])
}
