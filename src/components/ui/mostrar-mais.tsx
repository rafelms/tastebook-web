import { CircleAlert, LoaderCircle } from 'lucide-react'
import { useEffect, useRef, type RefObject } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { focoContinuaEm, useManterVisivel } from '@/lib/foco'

type MostrarMaisProps = {
  temMais: boolean
  carregando: boolean
  erro?: string
  ocorrenciaDoErro?: number
  quantidade: number
  listaRef: RefObject<HTMLElement | null>
  tituloRef: RefObject<HTMLElement | null>
  onCarregar: () => void
  rotulo?: string
}

export function MostrarMais({
  temMais,
  carregando,
  erro,
  ocorrenciaDoErro,
  quantidade,
  listaRef,
  tituloRef,
  onCarregar,
  rotulo = 'Mostrar mais',
}: MostrarMaisProps) {
  const botaoRef = useRef<HTMLButtonElement>(null)
  const anteriorRef = useRef<number | null>(null)
  useManterVisivel(botaoRef, Boolean(erro), ocorrenciaDoErro)

  useEffect(() => {
    const anterior = anteriorRef.current
    if (anterior === null || carregando || erro) {
      return
    }
    if (temMais) {
      if (quantidade > anterior) {
        anteriorRef.current = null
      }
      return
    }
    anteriorRef.current = null
    if (!focoContinuaEm(botaoRef.current)) {
      return
    }
    const item = listaRef.current?.children[anterior]
    if (item instanceof HTMLElement) {
      item.setAttribute('tabindex', '-1')
      item.focus()
    } else {
      tituloRef.current?.focus()
    }
  }, [temMais, carregando, erro, quantidade, listaRef, tituloRef])

  function carregar() {
    if (carregando) {
      return
    }
    anteriorRef.current = quantidade
    onCarregar()
  }

  let texto = erro ? 'Tentar de novo' : rotulo
  if (carregando) {
    texto = 'Carregando…'
  }

  return (
    <>
      {erro && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" />
          <p>{erro}</p>
        </Alert>
      )}
      {temMais && (
        <Button ref={botaoRef} className="scroll-mb-2" variant="outline" onClick={carregar} aria-disabled={carregando || undefined}>
          {carregando && <LoaderCircle aria-hidden="true" className="animate-spin" />}
          {texto}
        </Button>
      )}
    </>
  )
}
