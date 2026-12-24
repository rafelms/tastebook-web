import { CircleAlert } from 'lucide-react'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { focoContinuaEm, useManterVisivel } from '@/lib/foco'
import { Spinner } from '@/components/ui/spinner'
import { useContagemDeFalhas } from '@/lib/useContagemDeFalhas'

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
  automatico?: boolean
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
  automatico = false,
}: MostrarMaisProps) {
  const botaoRef = useRef<HTMLButtonElement>(null)
  const anteriorRef = useRef<number | null>(null)
  const [pelaPessoa, setPelaPessoa] = useState(false)
  useManterVisivel(botaoRef, Boolean(erro) && pelaPessoa, ocorrenciaDoErro)
  const carregarSozinhoRef = useRef(onCarregar)
  const falhas = useContagemDeFalhas(carregando)
  useEffect(() => {
    carregarSozinhoRef.current = onCarregar
  })
  const podeCarregarSozinho = automatico && temMais && !carregando && !erro

  useEffect(() => {
    const botao = botaoRef.current
    if (!podeCarregarSozinho || !botao || typeof IntersectionObserver === 'undefined') {
      return
    }
    let carregou = false
    const observador = new IntersectionObserver(
      (entradas) => {
        if (!carregou && entradas.some((entrada) => entrada.isIntersecting) && !botao.matches(':focus-visible')) {
          carregou = true
          setPelaPessoa(false)
          carregarSozinhoRef.current()
        }
      },
      { rootMargin: '0px 0px 400px 0px' },
    )
    observador.observe(botao)
    return () => observador.disconnect()
  }, [podeCarregarSozinho, quantidade])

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
    setPelaPessoa(true)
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
          <p key={falhas} data-slot="mensagem">{erro}</p>
        </Alert>
      )}
      {temMais && (
        <Button
          onFocus={() => {
            if (automatico && carregando) {
              anteriorRef.current = quantidade
            }
          }}
          ref={botaoRef} type="button" className="scroll-mb-2" variant="outline" onClick={carregar} aria-disabled={carregando || undefined}>
          {carregando && <Spinner />}
          {texto}
        </Button>
      )}
    </>
  )
}
