import { useQuery } from '@tanstack/react-query'
import { CircleAlert, LoaderCircle, Plus } from 'lucide-react'
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useBlocker } from 'react-router'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { ApiError, mensagemSemConexao } from '@/lib/apiError'
import { focarCampo } from '@/lib/foco'
import type { EstadoNovaVisita } from '@/lib/novaVisita'
import { buscarRestaurante, chavesDoRestaurante, detalhesDoRestaurante } from '@/lib/restaurantes'
import { ConfirmacaoDeSaida } from './ConfirmacaoDeSaida'
import { lerErrosDaVisita, semErros, type ErrosDoServidor } from './erros'
import { EscolhaDoRestaurante, type RestauranteEscolhido } from './EscolhaDoRestaurante'
import { usePublicarVisita } from './hooks'
import { LinhaDoPrato } from './LinhaDoPrato'
import { NotaDaVisita } from './NotaDaVisita'
import { errosDaLinha, lerNota, linhaVazia, maximoDePratos, type LinhaDePrato } from './pratos'

const estrelasIniciais = 4
const maximoDoComentario = 2000
const controlesSemQuebra = /[^\P{Cc}\n]/gu

export type VisitaPublicada = { restauranteId: string; veioDaPaginaDele: boolean }

type NovaVisitaFormProps = {
  inicial?: EstadoNovaVisita
  onPublicada: (publicada: VisitaPublicada) => void
}

export function NovaVisitaForm({ inicial, onPublicada }: NovaVisitaFormProps) {
  const [pratoInicial] = useState(inicial?.prato?.nome ?? '')
  const [idInicial, setIdInicial] = useState(inicial?.restaurante.id)
  const [escolhido, setEscolhido] = useState<RestauranteEscolhido | null>(inicial?.restaurante ?? null)
  const [avisoDoRestaurante, setAvisoDoRestaurante] = useState<string>()
  const [estrelas, setEstrelas] = useState(estrelasIniciais)
  const [linhas, setLinhas] = useState<LinhaDePrato[]>([{ id: 1, nome: pratoInicial, nota: '' }])
  const proximaLinha = useRef(2)
  const [aberta, setAberta] = useState<number | null>(null)
  const [comentario, setComentario] = useState('')
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [servidor, setServidor] = useState<ErrosDoServidor>(semErros)
  const [tentativas, setTentativas] = useState(0)
  const publicar = usePublicarVisita()
  const publicada = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  const buscaRef = useRef<HTMLInputElement>(null)
  const adicionarRef = useRef<HTMLButtonElement>(null)
  const avisoRef = useRef<HTMLDivElement>(null)
  const focoPendente = useRef<number | 'adicionar' | null>(null)
  const comentarioId = useId()
  const pratosId = useId()

  const detalhe = useQuery({
    queryKey: chavesDoRestaurante.detalhe(escolhido?.id ?? ''),
    queryFn: () => buscarRestaurante(escolhido?.id ?? ''),
    enabled: Boolean(escolhido) && !escolhido?.detalhes,
    retry: false,
  })
  const sumiu = detalhe.error instanceof ApiError && (detalhe.error.status === 404 || detalhe.error.status === 400)
  if (escolhido && !escolhido.detalhes && sumiu) {
    setEscolhido(null)
    setIdInicial(undefined)
    setAvisoDoRestaurante('Esse restaurante não está mais no Tastebook. Escolha outro.')
  }
  const restaurante = escolhido && {
    ...escolhido,
    detalhes: escolhido.detalhes ?? (detalhe.data ? detalhesDoRestaurante(detalhe.data) : undefined),
  }

  const sujo =
    comentario !== '' ||
    estrelas !== estrelasIniciais ||
    escolhido?.id !== idInicial ||
    linhas.filter((linha) => !linhaVazia(linha)).map((linha) => `${linha.nome}|${linha.nota}`).join('\n') !==
      (pratoInicial ? `${pratoInicial}|` : '')

  const focoAnteriorRef = useRef<Element | null>(null)
  const errouComEleAbertoRef = useRef(false)
  const bloqueioAbertoRef = useRef(false)
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => {
    const bloquear = sujo && !publicada.current && currentLocation.pathname !== nextLocation.pathname
    const comFoco = document.activeElement
    if (bloquear && !comFoco?.closest('[data-slot="alert-dialog-content"]')) {
      focoAnteriorRef.current = comFoco
    }
    return bloquear
  })

  useEffect(() => {
    bloqueioAbertoRef.current = bloqueio.state === 'blocked'
  }, [bloqueio.state])

  const locais = errosDaLinha(linhas)
  const erroDoRestaurante = servidor.restaurante ?? (tentouEnviar && !escolhido ? 'Escolha um restaurante.' : undefined)

  function focarErro() {
    const invalido = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalido]')
    if (invalido) {
      focarCampo(invalido)
    } else {
      avisoRef.current?.focus()
      avisoRef.current?.scrollIntoView?.({ block: 'nearest' })
    }
    return Boolean(invalido ?? avisoRef.current)
  }

  useEffect(() => {
    const alvo = focoPendente.current
    if (alvo === 'adicionar') {
      adicionarRef.current?.focus()
    } else if (alvo !== null) {
      formRef.current?.querySelector<HTMLInputElement>(`[data-linha="${alvo}"][data-campo="nome"]`)?.focus()
    }
    focoPendente.current = null
  }, [linhas])

  useEffect(() => {
    if (tentativas === 0) {
      return
    }
    if (bloqueioAbertoRef.current) {
      errouComEleAbertoRef.current = true
      return
    }
    const invalido = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalido]')
    if (invalido) {
      focarCampo(invalido)
    } else if (avisoRef.current) {
      avisoRef.current.scrollIntoView?.({ block: 'nearest' })
    } else {
      formRef.current?.querySelector('[data-slot="field-error"]')?.scrollIntoView?.({ block: 'center' })
    }
  }, [tentativas])

  function limparDoServidor(troca: Partial<ErrosDoServidor>) {
    setServidor((atual) => ({ ...atual, ...troca }))
  }

  function mudarLinha(id: number, troca: Partial<LinhaDePrato>) {
    setLinhas((atuais) => atuais.map((linha) => (linha.id === id ? { ...linha, ...troca } : linha)))
    setServidor((atual) => {
      const pratos = { ...atual.pratos }
      delete pratos[id]
      return { ...atual, pratos }
    })
  }

  function adicionar() {
    const id = proximaLinha.current++
    focoPendente.current = id
    setLinhas((atuais) => [...atuais, { id, nome: '', nota: '' }])
  }

  function remover(id: number) {
    const posicao = linhas.findIndex((linha) => linha.id === id)
    const restantes = linhas.filter((linha) => linha.id !== id)
    focoPendente.current = restantes[posicao]?.id ?? restantes[posicao - 1]?.id ?? 'adicionar'
    setLinhas(restantes)
    setAberta(null)
  }

  function aoTeclar(evento: KeyboardEvent<HTMLFormElement>) {
    if (evento.key === 'Enter' && evento.target instanceof HTMLInputElement) {
      evento.preventDefault()
    }
  }

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (publicar.isPending) {
      return
    }
    setTentouEnviar(true)
    setAberta(null)
    const temErro = !escolhido || locais.some((erro) => erro.nome || erro.nota)
    if (temErro) {
      setServidor(semErros)
      setTentativas((atual) => atual + 1)
      return
    }
    if (!navigator.onLine) {
      setServidor({ geral: mensagemSemConexao, pratos: {} })
      setTentativas((atual) => atual + 1)
      return
    }
    const enviadas = linhas.filter((linha) => !linhaVazia(linha))
    setServidor(semErros)
    publicar.mutate(
      {
        restaurantId: escolhido.id,
        stars: estrelas,
        comment: comentario.trim() ? comentario : undefined,
        dishes: enviadas.map((linha) => ({ name: linha.nome.trim(), score: lerNota(linha.nota) ?? undefined })),
      },
      {
        onSuccess: () => {
          publicada.current = true
          onPublicada({
            restauranteId: escolhido.id,
            veioDaPaginaDele: inicial?.veioDaPagina === true && inicial.restaurante.id === escolhido.id,
          })
        },
        onError: (erro) => {
          setServidor(lerErrosDaVisita(erro, enviadas.map((linha) => linha.id)))
          setTentativas((atual) => atual + 1)
        },
      },
    )
  }

  return (
    <form ref={formRef} noValidate onSubmit={enviar} onKeyDown={aoTeclar} className="flex flex-col gap-7">
      <EscolhaDoRestaurante
        escolhido={restaurante}
        aviso={avisoDoRestaurante}
        erro={erroDoRestaurante}
        campoRef={buscaRef}
        onEscolher={(novo) => {
          setEscolhido(novo)
          setAvisoDoRestaurante(undefined)
          limparDoServidor({ restaurante: undefined })
        }}
        onTrocar={() => {
          setEscolhido(null)
          setAberta(null)
        }}
      />

      <NotaDaVisita
        valor={estrelas}
        erro={servidor.estrelas}
        onChange={(valor) => {
          setEstrelas(valor)
          limparDoServidor({ estrelas: undefined })
        }}
      />

      <section aria-labelledby={pratosId} className="flex flex-col gap-3">
        <div>
          <h2 id={pratosId} className="text-xl font-bold">
            O que você provou?
          </h2>
          <p className="text-sm text-muted-foreground">Opcional. A nota vai de 0 a 10 e pode ficar em branco.</p>
        </div>
        {linhas.length > 0 && (
          <>
            <div aria-hidden="true" className="grid grid-cols-[minmax(0,1fr)_5rem_2.75rem] gap-2 text-sm font-semibold">
              <span className="pl-1">Prato</span>
              <span className="pl-1">Nota</span>
            </div>
            <ul className="flex flex-col gap-3">
              {linhas.map((linha, indice) => {
                const local = locais[indice]
                const doServidor = servidor.pratos[linha.id]
                return (
                  <LinhaDoPrato
                    key={linha.id}
                    linha={linha}
                    numero={indice + 1}
                    restauranteId={escolhido?.id}
                    aberta={aberta === linha.id}
                    erroDoNome={doServidor?.nome ?? (tentouEnviar || local?.repetido ? local?.nome : undefined)}
                    erroDaNota={doServidor?.nota ?? (tentouEnviar ? local?.nota : undefined)}
                    onMudar={(troca) => mudarLinha(linha.id, troca)}
                    onAbrir={() => setAberta(linha.id)}
                    onFechar={() => setAberta((atual) => (atual === linha.id ? null : atual))}
                    onRemover={() => remover(linha.id)}
                  />
                )
              })}
            </ul>
          </>
        )}
        {linhas.length < maximoDePratos ? (
          <Button ref={adicionarRef} type="button" variant="outline" onClick={adicionar}>
            <Plus aria-hidden="true" />
            Adicionar prato
          </Button>
        ) : (
          <p className="text-sm text-muted-foreground">A visita aceita até {maximoDePratos} pratos.</p>
        )}
      </section>

      <div data-slot="field" className="flex flex-col gap-2">
        <label htmlFor={comentarioId} className="text-xl font-bold">
          Como foi a experiência?
        </label>
        <textarea
          id={comentarioId}
          rows={4}
          maxLength={maximoDoComentario}
          aria-invalid={servidor.comentario ? true : undefined}
          aria-describedby={`${comentarioId}-ajuda${servidor.comentario ? ` ${comentarioId}-erro` : ''}`}
          className="min-h-30 w-full resize-y rounded-2xl border border-input bg-card px-5 py-3.5 text-base leading-6 aria-invalid:border-destructive"
          value={comentario}
          onFocus={(evento) => evento.currentTarget.scrollIntoView?.({ block: 'nearest' })}
          onChange={(evento) => {
            setComentario(evento.target.value.replace(/\r\n?/g, '\n').replace(controlesSemQuebra, ' '))
            limparDoServidor({ comentario: undefined })
          }}
        />
        <p id={`${comentarioId}-ajuda`} className="text-sm text-muted-foreground">
          Opcional. Em branco, aparece como “Visita registrada.”
        </p>
        <FieldError id={`${comentarioId}-erro`}>{servidor.comentario}</FieldError>
      </div>

      {servidor.geral && (
        <Alert ref={avisoRef} tabIndex={-1} role="alert" variant="destructive" className="scroll-my-2">
          <CircleAlert aria-hidden="true" />
          <div className="flex flex-col items-start gap-1">
            <p>{servidor.geral}</p>
            {servidor.incerto && escolhido && (
              <Link to={`/r/${escolhido.id}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center font-semibold underline">
                Abrir a página do restaurante em outra aba
              </Link>
            )}
          </div>
        </Alert>
      )}

      <div
        data-acao-fixa
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-background px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] lg:static lg:justify-end lg:border-0 lg:p-0"
      >
        <Button type="submit" size="lg" className="w-full lg:w-auto" aria-disabled={publicar.isPending || undefined}>
          {publicar.isPending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
          {publicar.isPending ? 'Publicando…' : 'Publicar visita'}
        </Button>
      </div>

      <ConfirmacaoDeSaida
        bloqueio={bloqueio}
        enviando={publicar.isPending}
        focoAnteriorRef={focoAnteriorRef}
        errouComEleAbertoRef={errouComEleAbertoRef}
        focarErro={focarErro}
        focarReserva={() => formRef.current?.querySelector('h2')?.focus()}
      />
    </form>
  )
}
