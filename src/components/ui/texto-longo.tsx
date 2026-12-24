import { useLayoutEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { comentariosAbertos } from '@/lib/comentariosAbertos'
import { cn } from '@/lib/utils'

const linhasVisiveis = 6

export function TextoLongo({ id, texto, de, className }: { id: string; texto: string; de: string; className?: string }) {
  const chave = `${useLocation().pathname}:${id}`
  const [aberto, setAberto] = useState(() => comentariosAbertos.has(chave))
  const textoRef = useRef<HTMLParagraphElement>(null)
  const botaoRef = useRef<HTMLButtonElement>(null)

  useLayoutEffect(() => {
    const paragrafo = textoRef.current
    const botao = botaoRef.current
    if (!paragrafo || !botao) {
      return
    }
    let montado = true
    const medir = () => {
      if (montado) {
        const linha = parseFloat(getComputedStyle(paragrafo).lineHeight) || 24
        botao.hidden = paragrafo.scrollHeight <= linha * linhasVisiveis + 1
      }
    }
    medir()
    const observador = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(medir)
    observador?.observe(paragrafo)
    void document.fonts?.ready.then(medir)
    return () => {
      montado = false
      observador?.disconnect()
    }
  }, [texto, aberto])

  function alternar() {
    if (aberto) {
      comentariosAbertos.delete(chave)
    } else {
      comentariosAbertos.add(chave)
    }
    setAberto(!aberto)
    if (aberto) {
      requestAnimationFrame(() => botaoRef.current?.scrollIntoView?.({ block: 'nearest' }))
    }
  }

  return (
    <div className={cn('flex flex-col items-start', className)}>
      <p ref={textoRef} className={cn('max-w-full leading-6 wrap-anywhere whitespace-pre-line', !aberto && 'line-clamp-6')}>
        {texto}
      </p>
      <button
        ref={botaoRef}
        type="button"
        hidden
        aria-expanded={aberto}
        onClick={alternar}
        className="mt-1 min-h-11 min-w-11 cursor-pointer rounded-sm font-semibold text-brand-text hover:underline"
      >
        {aberto ? 'Ver menos' : 'Ver mais'} <span className="sr-only">do comentário de {de}</span>
      </button>
    </div>
  )
}
