import { useEffect, useRef } from 'react'

export function useFecharAoSair(fechar: () => void) {
  const apertando = useRef(false)

  useEffect(() => {
    const apertar = () => (apertando.current = true)
    const soltar = () => (apertando.current = false)
    document.addEventListener('mousedown', apertar, true)
    document.addEventListener('mouseup', soltar, true)
    return () => {
      document.removeEventListener('mousedown', apertar, true)
      document.removeEventListener('mouseup', soltar, true)
    }
  }, [])

  return (campo: HTMLElement) => {
    const fecharSeSaiu = () => {
      if (document.activeElement !== campo) {
        fechar()
      }
    }
    if (apertando.current) {
      document.addEventListener('mouseup', () => window.setTimeout(fecharSeSaiu), { once: true })
    } else {
      fecharSeSaiu()
    }
  }
}
