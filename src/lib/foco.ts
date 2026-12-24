import { useEffect, type RefObject } from 'react'

export function focoContinuaEm(elemento: HTMLElement | null) {
  return document.activeElement === elemento || document.activeElement === document.body
}

export function useManterVisivel(
  ref: RefObject<HTMLElement | null>,
  ativo: boolean,
  ocorrencia: unknown,
  avisoRef?: RefObject<HTMLElement | null>,
) {
  useEffect(() => {
    if (!ativo) {
      return
    }
    if (focoContinuaEm(ref.current)) {
      ref.current?.scrollIntoView?.({ block: 'nearest' })
    } else if (avisoRef?.current?.closest('form')?.contains(document.activeElement)) {
      avisoRef.current.scrollIntoView?.({ block: 'nearest' })
    }
  }, [ref, ativo, ocorrencia, avisoRef])
}

export function focarSeContinuaDentro(area: HTMLElement | null, destino: HTMLElement | null) {
  if (area?.contains(document.activeElement) || document.activeElement === document.body) {
    destino?.focus()
  }
}

export function focarCampo(campo: HTMLElement | null) {
  campo?.focus()
  campo?.closest('[data-slot="field"]')?.scrollIntoView?.({ block: 'center' })
}

export function focarConteudo() {
  if (!focoContinuaEm(null)) {
    return
  }
  const conteudo = document.getElementById('conteudo')
  conteudo?.setAttribute('tabindex', '-1')
  conteudo?.focus({ preventScroll: true })
}
