import { useEffect, useRef } from 'react'

const fimDoAperto = ['mouseup', 'dragend'] as const

export function useFecharAoSair(fechar: () => void) {
  const apertando = useRef(false)

  useEffect(() => {
    const apertar = () => (apertando.current = true)
    const soltar = () => (apertando.current = false)
    document.addEventListener('mousedown', apertar, true)
    fimDoAperto.forEach((evento) => document.addEventListener(evento, soltar, true))
    return () => {
      document.removeEventListener('mousedown', apertar, true)
      fimDoAperto.forEach((evento) => document.removeEventListener(evento, soltar, true))
    }
  }, [])

  return (campo: HTMLElement) => {
    const fecharSeSaiu = () => {
      if (document.activeElement !== campo) {
        fechar()
      }
    }
    if (!apertando.current) {
      fecharSeSaiu()
      return
    }
    const terminar = () => {
      fimDoAperto.forEach((evento) => document.removeEventListener(evento, terminar))
      window.setTimeout(fecharSeSaiu)
    }
    fimDoAperto.forEach((evento) => document.addEventListener(evento, terminar))
  }
}
