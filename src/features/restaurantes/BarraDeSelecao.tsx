import { CircleAlert, X } from 'lucide-react'
import { useEffect, useRef, type RefObject } from 'react'
import { Button } from '@/components/ui/button'
import type { SituacaoDoCandidato } from './candidatos'
import { estaAVista, type ItemMarcado } from './alvoDaBarra'

type BarraDeSelecaoProps = {
  quantidade: number
  situacao: SituacaoDoCandidato
  ocupada: boolean
  erro?: string
  aviso?: string
  alvoRef: RefObject<ItemMarcado | null>
  onAprovar: () => void
  onDescartar: () => void
  onCorrigir: (origem: HTMLElement) => void
  onRestaurar: () => void
  onLimpar: () => void
}

function movimentoReduzido() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

export function BarraDeSelecao({ quantidade, situacao, ocupada, erro, aviso, alvoRef, onAprovar, onDescartar, onCorrigir, onRestaurar, onLimpar }: BarraDeSelecaoProps) {
  const raizRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const raiz = raizRef.current
    if (!raiz || typeof ResizeObserver === 'undefined') {
      return
    }
    const caixa: HTMLDivElement = raiz
    const html = document.documentElement
    html.dataset.selecao = 'sim'
    type Medida = { elemento: HTMLElement; visivel: boolean }
    let marcado: Medida | null = null
    let focado: Medida | null = null
    let anterior: { altura: number; largura: number } | null = null

    function elementoComFoco() {
      const ativo = document.activeElement
      if (!(ativo instanceof HTMLElement) || ativo === document.body || caixa.contains(ativo) || ativo.closest('[role=alertdialog]')) {
        return null
      }
      return ativo
    }

    function medida(elemento: HTMLElement | null | undefined): Medida | null {
      return elemento?.isConnected ? { elemento, visivel: estaAVista(elemento, caixa.getBoundingClientRect().top) } : null
    }

    function medir() {
      marcado = medida(alvoRef.current?.elemento)
      focado = medida(elementoComFoco())
    }

    function acompanhar() {
      const { height: altura, width: largura, top: topoNovo } = caixa.getBoundingClientRect()
      html.style.setProperty('--altura-da-barra', `${Math.ceil(altura)}px`)
      const topoSubiu = anterior === null || (largura === anterior.largura && altura > anterior.altura + 0.5)
      anterior = { altura, largura }
      if (!topoSubiu) {
        medir()
        return
      }
      const candidatos: { elemento: HTMLElement; estavaAVista: boolean }[] = []
      const alvo = alvoRef.current
      if (alvo?.elemento.isConnected) {
        candidatos.push({ elemento: alvo.elemento, estavaAVista: marcado?.elemento === alvo.elemento ? marcado.visivel : alvo.visivelAntes })
      }
      const foco = elementoComFoco()
      if (foco) {
        candidatos.push({ elemento: foco, estavaAVista: focado?.elemento === foco ? focado.visivel : estaAVista(foco, window.innerHeight) })
      }
      const cobertos = candidatos
        .filter((candidato) => candidato.estavaAVista && candidato.elemento.getBoundingClientRect().bottom > topoNovo)
        .sort((um, outro) => outro.elemento.getBoundingClientRect().bottom - um.elemento.getBoundingClientRect().bottom)
      cobertos[0]?.elemento.scrollIntoView({ block: 'nearest', behavior: movimentoReduzido() ? 'auto' : 'smooth' })
      medir()
    }

    const observador = new ResizeObserver(acompanhar)
    observador.observe(caixa)
    window.addEventListener('scroll', medir, { passive: true })
    document.addEventListener('focusin', medir)
    acompanhar()
    return () => {
      observador.disconnect()
      window.removeEventListener('scroll', medir)
      document.removeEventListener('focusin', medir)
      html.style.removeProperty('--altura-da-barra')
      delete html.dataset.selecao
    }
  }, [alvoRef])

  return (
    <div ref={raizRef} role="region" aria-label="Ações da seleção" className="fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:pl-64">
      <div className="vidro vidro-denso flex w-full max-w-[45rem] flex-col gap-3 rounded-[2rem] p-4 lg:flex-row lg:items-center">
        <div className="flex items-center justify-between gap-3 pl-2 lg:mr-auto lg:justify-start">
          <div className="flex flex-col">
            {aviso ? (
              <p role="status" className="font-semibold whitespace-nowrap">
                {aviso}
              </p>
            ) : (
              <p aria-live="polite" className="font-semibold whitespace-nowrap">
                {quantidade} {quantidade === 1 ? 'selecionado' : 'selecionados'}
              </p>
            )}
          </div>
          <Button type="button" variant="livre" size="icon" aria-label="Desmarcar todos" onClick={onLimpar} disabled={ocupada}>
            <X aria-hidden="true" />
          </Button>
        </div>
        {erro && (
          <p role="alert" className="flex min-w-0 items-start gap-2 pl-2 text-[0.9375rem] font-medium text-destructive lg:flex-1">
            <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{erro}</span>
          </p>
        )}
        {situacao === 'pending' ? (
          <div className="grid grid-cols-3 gap-2 lg:flex">
            <Button type="button" variant="secondary" className="min-h-12 px-2 text-[0.9375rem] whitespace-nowrap" onClick={(evento) => onCorrigir(evento.currentTarget)} disabled={ocupada}>
              Corrigir
            </Button>
            <Button type="button" variant="secondary" className="min-h-12 px-2 text-[0.9375rem] whitespace-nowrap" onClick={onDescartar} disabled={ocupada}>
              Descartar
            </Button>
            <Button type="button" variant="default" className="min-h-12 px-2 text-[0.9375rem] whitespace-nowrap" onClick={onAprovar} disabled={ocupada}>
              Aprovar
            </Button>
          </div>
        ) : (
          <Button type="button" variant="default" className="min-h-12 w-full px-4 text-[0.9375rem] lg:w-auto" onClick={onRestaurar} disabled={ocupada}>
            Restaurar
          </Button>
        )}
      </div>
    </div>
  )
}
