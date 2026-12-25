import { useQuery } from '@tanstack/react-query'
import { CircleAlert, History, Plus } from 'lucide-react'
import { useEffect, useId, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type ReactNode, type Ref } from 'react'
import { Link, useBlocker } from 'react-router'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { FieldError } from '@/components/ui/field'
import { ApiError, mensagemSemConexao } from '@/lib/apiError'
import {
  assinarEnvios,
  desmarcarRestaurante,
  marcarEnvio,
  temEnvioSemConfirmacao,
  textoDosEnvios,
} from '@/lib/enviosSemConfirmacao'
import { focarCampo } from '@/lib/foco'
import type { EstadoNovaVisita } from '@/lib/novaVisita'
import { buscarRestaurante, chavesDoRestaurante, detalhesDoRestaurante } from '@/lib/restaurantes'
import { ConfirmacaoDeSaida } from './ConfirmacaoDeSaida'
import { lerErrosDaVisita, mensagemIncerta, semErros, type ErrosDoServidor } from './erros'
import { EscolhaDoRestaurante, type RestauranteEscolhido } from './EscolhaDoRestaurante'
import { usePublicarVisita } from './hooks'
import { LinhaDoPrato } from './LinhaDoPrato'
import { NotaDaVisita } from './NotaDaVisita'
import { errosDaLinha, lerNota, linhaVazia, maximoDePratos, type LinhaDePrato } from './pratos'
import {
  apagarRascunhoIgual,
  assumirRascunho,
  descartarRascunho,
  encerrarRascunho,
  estrelasIniciais,
  formularioSujo,
  gravarRascunho,
  maximoDoComentario,
  novoId,
  type ConteudoDaVisita,
  type RascunhoDevolvido,
} from './rascunho'
import { Spinner } from '@/components/ui/spinner'

const textoDaRecuperacao = 'Recuperamos o que você tinha preenchido.'
const controlesSemQuebra = /[^\P{Cc}\n]/gu

export type VisitaPublicada = { restauranteId: string; veioDaPaginaDele: boolean }

type NovaVisitaFormProps = {
  inicial?: EstadoNovaVisita
  devolvido?: RascunhoDevolvido
  usuarioId: string
  entrada: string
  focarAoAbrir?: boolean
  cabecalho: ReactNode
  onRecomecar: () => void
  onPublicada: (publicada: VisitaPublicada) => void
}

type RestauranteAvisado = { id: string; nome: string }

type AvisoDeErroProps = {
  ref?: Ref<HTMLDivElement>
  mensagem: string
  vez?: number
  restaurantes?: RestauranteAvisado[]
  escolhidoId?: string
}

function AvisoDeErro({ ref, mensagem, vez, restaurantes = [], escolhidoId }: AvisoDeErroProps) {
  return (
    <Alert ref={ref} tabIndex={-1} role="alert" variant="destructive" className="scroll-my-2">
      <CircleAlert aria-hidden="true" />
      <div className="flex flex-col items-start gap-1">
        <p key={vez}>{mensagem}</p>
        {restaurantes.map(({ id, nome }) => (
          <Link key={id} to={`/r/${id}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center font-semibold underline">
            {escolhidoId && (id !== escolhidoId || restaurantes.length > 1)
              ? `Abrir a página de ${nome} em outra aba`
              : 'Abrir a página do restaurante em outra aba'}
          </Link>
        ))}
      </div>
    </Alert>
  )
}

export function NovaVisitaForm({
  inicial,
  devolvido,
  usuarioId,
  entrada,
  focarAoAbrir,
  cabecalho,
  onRecomecar,
  onPublicada,
}: NovaVisitaFormProps) {
  const [pratoInicial] = useState(inicial?.prato?.nome ?? '')
  const [idInicial, setIdInicial] = useState(inicial?.restaurante.id)
  const [escolhido, setEscolhido] = useState<RestauranteEscolhido | null>(devolvido ? devolvido.restaurante : (inicial?.restaurante ?? null))
  const [avisoDoRestaurante, setAvisoDoRestaurante] = useState<string>()
  const [estrelas, setEstrelas] = useState(devolvido?.estrelas ?? estrelasIniciais)
  const [linhas, setLinhas] = useState<LinhaDePrato[]>(() =>
    (devolvido?.pratos ?? [{ nome: pratoInicial, nota: '' }]).map((prato, indice) => ({ ...prato, id: indice + 1 })),
  )
  const proximaLinha = useRef(linhas.length + 1)
  const [aberta, setAberta] = useState<number | null>(null)
  const [comentario, setComentario] = useState(devolvido?.comentario ?? '')
  const [tentouEnviar, setTentouEnviar] = useState(false)
  const [servidor, setServidor] = useState<ErrosDoServidor>(semErros)
  const [falhaIncerta, setFalhaIncerta] = useState<RestauranteAvisado & { vez: number }>()
  const [envioNoAr, setEnvioNoAr] = useState<string>()
  const envios = useSyncExternalStore(assinarEnvios, textoDosEnvios)
  const [anuncio, setAnuncio] = useState('')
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

  const conteudo: ConteudoDaVisita = {
    restaurante: escolhido && { id: escolhido.id, nome: escolhido.nome },
    estrelas,
    pratos: linhas.map(({ nome, nota }) => ({ nome, nota })),
    comentario,
  }
  const sujo = formularioSujo(conteudo, idInicial, pratoInicial)
  const conteudoEmTexto = JSON.stringify(conteudo)

  const [rascunhoId] = useState(novoId)
  const recuperou = devolvido !== undefined
  const gravadoRef = useRef(devolvido && !devolvido.completado ? conteudoEmTexto : undefined)

  useEffect(() => {
    if (devolvido) {
      assumirRascunho(devolvido.id, rascunhoId)
    }
  }, [devolvido, rascunhoId])

  useEffect(() => {
    if (publicada.current) {
      return
    }
    if (!sujo) {
      if (gravadoRef.current !== undefined) {
        gravadoRef.current = undefined
        descartarRascunho(rascunhoId)
      }
    } else if (gravadoRef.current !== conteudoEmTexto) {
      gravadoRef.current = conteudoEmTexto
      gravarRascunho(usuarioId, { ...conteudo, id: rascunhoId, entrada })
    }
  })

  useEffect(() => {
    if (focarAoAbrir) {
      formRef.current?.querySelector('h2')?.focus()
    }
  }, [focarAoAbrir])

  useEffect(() => {
    if (!recuperou) {
      return
    }
    const timer = window.setTimeout(() => setAnuncio(textoDaRecuperacao), 100)
    return () => window.clearTimeout(timer)
  }, [recuperou])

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

  const escolhidoSemConfirmacao =
    escolhido !== null &&
    (falhaIncerta?.id === escolhido.id || temEnvioSemConfirmacao(envios, usuarioId, escolhido.id, envioNoAr))
  const restaurantesAvisados = [
    ...(escolhidoSemConfirmacao ? [escolhido] : []),
    ...(falhaIncerta && falhaIncerta.id !== escolhido?.id ? [falhaIncerta] : []),
  ]
  const locais = errosDaLinha(linhas)
  const erroDoRestaurante = servidor.restaurante ?? (tentouEnviar && !escolhido ? 'Escolha um restaurante.' : undefined)

  function focarErro() {
    const invalido = formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalido]')
    if (invalido) {
      focarCampo(invalido)
    } else {
      avisoRef.current?.focus()
      avisoRef.current?.scrollIntoView?.({ block: 'center' })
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
      avisoRef.current.scrollIntoView?.({ block: 'center' })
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
    if (envioNoAr) {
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
    if (falhaIncerta?.id !== escolhido.id) {
      setFalhaIncerta(undefined)
    }
    const envioId = novoId()
    setEnvioNoAr(envioId)
    marcarEnvio(usuarioId, envioId, escolhido.id)
    const publicado = conteudo
    publicar.mutate(
      {
        visita: {
          restaurantId: escolhido.id,
          stars: estrelas,
          comment: comentario.trim() ? comentario : undefined,
          dishes: enviadas.map((linha) => ({ name: linha.nome.trim(), score: lerNota(linha.nota) ?? undefined })),
        },
        envioId,
        rascunhoId,
      },
      {
        onSuccess: () => {
          publicada.current = true
          desmarcarRestaurante(usuarioId, escolhido.id)
          apagarRascunhoIgual(usuarioId, publicado)
          onPublicada({
            restauranteId: escolhido.id,
            veioDaPaginaDele: inicial?.veioDaPagina === true && inicial.restaurante.id === escolhido.id,
          })
        },
        onError: (erro) => {
          setEnvioNoAr(undefined)
          const lidos = lerErrosDaVisita(erro, enviadas.map((linha) => linha.id))
          setServidor(lidos)
          if (lidos.incerto) {
            setFalhaIncerta((atual) => ({ id: escolhido.id, nome: escolhido.nome, vez: (atual?.vez ?? 0) + 1 }))
          }
          setTentativas((atual) => atual + 1)
        },
      },
    )
  }

  return (
    <form ref={formRef} noValidate onSubmit={enviar} onKeyDown={aoTeclar} className="flex flex-col gap-8">
      <TopoColorido comVoltar classeDaForma="-top-8 -right-24 h-[24rem] lg:-top-12 lg:right-15 lg:h-[30rem]">
        <div className="mx-auto flex w-full max-w-[40rem] flex-col gap-5">
          {cabecalho}
          {recuperou && (
            <Alert>
              <History aria-hidden="true" />
              <div className="flex flex-col items-start gap-2">
                <p aria-hidden="true">{textoDaRecuperacao}</p>
                <p role="status" className="sr-only">
                  {anuncio}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  aria-disabled={publicar.isPending || undefined}
                  onClick={() => {
                    if (!publicar.isPending) {
                      encerrarRascunho(rascunhoId)
                      onRecomecar()
                    }
                  }}
                >
                  Começar de novo
                </Button>
              </div>
            </Alert>
          )}

          <div className="flex flex-col gap-3">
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
            {restaurantesAvisados.length > 0 && (
              <AvisoDeErro
                ref={servidor.incerto ? avisoRef : undefined}
                mensagem={mensagemIncerta}
                vez={falhaIncerta?.vez ?? 0}
                restaurantes={restaurantesAvisados}
                escolhidoId={escolhido?.id}
              />
            )}
          </div>
        </div>
      </TopoColorido>

      <div className="mx-auto flex w-full max-w-[40rem] flex-col gap-8">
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
            <h2 id={pratosId} className="text-[1.375rem] leading-tight font-bold tracking-tight">
              O que você provou?
            </h2>
            <p className="text-sm text-muted-foreground">Opcional. A nota vai de 0 a 10 e pode ficar em branco.</p>
          </div>
          {linhas.length > 0 && (
            <>
              <div aria-hidden="true" className="grid grid-cols-[minmax(0,1fr)_min(4.75rem,24vw)_min(2.75rem,14vw)] gap-[min(0.5rem,2.5vw)] text-sm font-semibold wrap-anywhere">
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
            <Button ref={adicionarRef} type="button" variant="livre" onClick={adicionar} className="min-h-11 self-start px-1 text-brand-text underline-offset-4 hover:underline">
              <Plus aria-hidden="true" />
              Adicionar prato
            </Button>
          ) : (
            <p className="text-sm text-muted-foreground">A visita aceita até {maximoDePratos} pratos.</p>
          )}
        </section>

        <div data-slot="field" className="flex flex-col gap-2">
          <label htmlFor={comentarioId} className="text-[1.375rem] leading-tight font-bold tracking-tight">
            Como foi a experiência?
          </label>
          <textarea
            id={comentarioId}
            rows={4}
            maxLength={maximoDoComentario}
            aria-invalid={servidor.comentario ? true : undefined}
            aria-describedby={`${comentarioId}-ajuda${servidor.comentario ? ` ${comentarioId}-erro` : ''}`}
            className="h-32 min-h-30 w-full resize-y rounded-lg border border-input bg-card px-4 py-3.5 text-base leading-6 aria-invalid:border-destructive"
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

        {servidor.geral && <AvisoDeErro key={tentativas} ref={avisoRef} mensagem={servidor.geral} />}

        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-28 bg-linear-to-t from-background from-20% to-transparent lg:hidden"
        />
        <div
          data-acao-fixa
          className="fixed inset-x-4 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 flex lg:static lg:justify-end"
        >
          <Button type="submit" size="lg" className="w-full max-lg:shadow-acao lg:w-auto" aria-disabled={publicar.isPending || undefined}>
            {publicar.isPending && <Spinner />}
            {publicar.isPending ? 'Publicando…' : 'Publicar visita'}
          </Button>
        </div>
      </div>

      <ConfirmacaoDeSaida
        bloqueio={bloqueio}
        enviando={publicar.isPending}
        focoAnteriorRef={focoAnteriorRef}
        errouComEleAbertoRef={errouComEleAbertoRef}
        focarErro={focarErro}
        focarReserva={() => formRef.current?.querySelector('h2')?.focus()}
        aoSair={() => encerrarRascunho(rascunhoId)}
      />
    </form>
  )
}
