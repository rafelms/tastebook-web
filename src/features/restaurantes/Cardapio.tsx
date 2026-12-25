import { ChevronDown, Plus } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ListaAgrupada } from '@/components/ui/lista-agrupada'
import { Pontilhado } from '@/components/ui/pontilhado'
import { Skeleton } from '@/components/ui/skeleton'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Esqueletos } from '@/components/ui/esqueletos'
import { LinkDePessoa } from '@/components/ui/link-de-pessoa'
import { MostrarMais } from '@/components/ui/mostrar-mais'
import { TextoLongo } from '@/components/ui/texto-longo'
import { mensagemDoErro } from '@/lib/apiError'
import { useEspera } from '@/lib/espera'
import { focarSeContinuaDentro } from '@/lib/foco'
import { formatDecimos } from '@/lib/format'
import type { EstadoNovaVisita } from '@/lib/novaVisita'
import { nomeDaPessoa } from '@/lib/pessoa'
import { chavesDoRestaurante, type Prato } from '@/lib/restaurantes'
import { useListaPorCursor } from '@/lib/useListaPorCursor'
import { cn } from '@/lib/utils'
import { listarAvaliacoes } from './api'
import { usePratos } from './hooks'
import { contar } from './notas'
import { useErroDoBloco } from '@/lib/useErroDoBloco'

const nenhumAberto = 'nenhum'

type Restaurante = EstadoNovaVisita['restaurante']

function resumoDoPrato(prato: Prato) {
  const notas = prato.rating == null ? 'Sem nota ainda' : contar(prato.ratingCount ?? 0, 'avaliação', 'avaliações')
  return prato.addedBy ? `${notas} · adicionado por ${nomeDaPessoa(prato.addedBy)}` : notas
}

function Avaliacoes({ prato, restaurante }: { prato: Prato; restaurante: Restaurante }) {
  const id = prato.id ?? ''
  const painelRef = useRef<HTMLDivElement>(null)
  const listaRef = useRef<HTMLUListElement>(null)
  const linkRef = useRef<HTMLAnchorElement>(null)
  const lista = useListaPorCursor(
    chavesDoRestaurante.avaliacoes(id),
    (cursor) => listarAvaliacoes(id, cursor),
    () => focarSeContinuaDentro(painelRef.current, linkRef.current),
  )
  const estado: EstadoNovaVisita = { restaurante, prato: { id, nome: prato.name ?? '' }, veioDaPagina: true }

  const erro = useErroDoBloco(lista)

  return (
    <div ref={painelRef} className="flex flex-col gap-4 px-(--margem) pt-1 pb-5">
      {lista.isPending && !erro && <Esqueletos rotulo="Carregando avaliações…" className="h-16" />}
      {Boolean(erro) && (
        <ErroDoBloco destinoRef={linkRef} erro={erro} carregando={lista.isFetching} onTentarDeNovo={() => void lista.refetch()} />
      )}
      {lista.isSuccess && lista.itens.length === 0 && (
        <p className="leading-6 text-muted-foreground">Ninguém deu nota para este prato ainda.</p>
      )}
      {lista.itens.length > 0 && (
        <ul ref={listaRef} aria-label={`Avaliações de ${prato.name}`} className="flex flex-col gap-4">
          {lista.itens.map((avaliacao) => (
            <li key={avaliacao.id} className="flex gap-3">
              <Avatar nome={nomeDaPessoa(avaliacao.author)} cor={avaliacao.author?.avatarColor ?? undefined} className="size-[min(2.25rem,11vw)] text-[length:min(0.75rem,3.75vw)]" />
              <div className="min-w-0 flex-1">
                <p className="flex justify-between gap-3 leading-6 font-semibold">
                  <LinkDePessoa pessoa={avaliacao.author} />
                  {avaliacao.score != null && <span className="text-sage-text">{formatDecimos(avaliacao.score)}</span>}
                </p>
                {avaliacao.comment && (
                  <TextoLongo
                    id={avaliacao.id ?? ''}
                    texto={avaliacao.comment}
                    de={nomeDaPessoa(avaliacao.author)}
                    className="mt-0.5"
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <MostrarMais
        rotulo="Ver mais avaliações"
        temMais={lista.hasNextPage && (!lista.isError || lista.isFetchNextPageError)}
        carregando={lista.isFetchingNextPage}
        erro={lista.isFetchNextPageError ? mensagemDoErro(lista.error) : undefined}
        ocorrenciaDoErro={lista.errorUpdatedAt}
        quantidade={lista.itens.length}
        listaRef={listaRef}
        tituloRef={linkRef}
        onCarregar={() => void lista.carregarMais()}
      />
      <Button asChild variant="secondary">
        <Link ref={linkRef} to="/nova-visita" state={estado}>
          Avaliar este prato
        </Link>
      </Button>
    </div>
  )
}

type ItemDoCardapioProps = {
  prato: Prato
  restaurante: Restaurante
  aberto: boolean
  onAlternar: () => void
}

function ItemDoCardapio({ prato, restaurante, aberto, onAlternar }: ItemDoCardapioProps) {
  const painelId = useId()
  const botaoRef = useRef<HTMLButtonElement>(null)
  const tocado = useRef(false)

  useEffect(() => {
    if (tocado.current && aberto) {
      botaoRef.current?.scrollIntoView?.({ block: 'nearest' })
    }
    tocado.current = false
  }, [aberto])

  return (
    <article>
      <h3>
        <button
          type="button"
          aria-expanded={aberto}
          aria-controls={aberto ? painelId : undefined}
          ref={botaoRef}
          onClick={() => {
            tocado.current = true
            onAlternar()
          }}
          className="grid w-full cursor-pointer grid-cols-[minmax(0,auto)_minmax(min(1.5rem,6.25vw),1fr)_auto_auto] items-baseline-last gap-x-[min(0.5rem,2.5vw)] rounded-2xl py-4 pr-[min(1rem,5vw)] pl-(--margem) text-left focus-visible:-outline-offset-3"
        >
          <span className="col-start-1 row-start-1 leading-6 font-semibold wrap-anywhere">{prato.name}</span>
          <span className="col-span-3 col-start-1 row-start-2 mt-1 text-sm wrap-anywhere text-muted-foreground">
            {resumoDoPrato(prato)}
          </span>
          {prato.rating != null && (
            <>
              <span className="col-start-3 row-start-1 text-[length:min(1.375rem,8.5vw)] leading-6 font-extrabold tracking-tight text-sage-text tabular-nums">
                <span className="sr-only">Nota </span>
                {formatDecimos(prato.rating)}
              </span>
              <Pontilhado className="col-start-2 row-start-1 min-w-0" />
            </>
          )}
          <ChevronDown
            aria-hidden="true"
            className={cn(
              'col-start-4 row-span-2 row-start-1 size-[min(1.25rem,6.25vw)] shrink-0 self-center text-muted-foreground transition-transform duration-200',
              aberto && 'rotate-180',
            )}
          />
        </button>
      </h3>
      {aberto && (
        <div id={painelId}>
          <Avaliacoes prato={prato} restaurante={restaurante} />
        </div>
      )}
    </article>
  )
}

function EsqueletoDoCardapio({ comNotas }: { comNotas: boolean }) {
  useEspera(true)

  return (
    <div role="status" className="divide-y divide-border">
      <span className="sr-only">Carregando o cardápio…</span>
      {(comNotas ? [0, 1, 2] : [0, 1]).map((linha) => (
        <div key={linha}>
          <div className="flex flex-col gap-1 py-4 pr-[min(1rem,5vw)] pl-(--margem)">
            <Skeleton className="h-6 w-1/2" />
            <Skeleton className="h-5 w-3/4" />
          </div>
          {comNotas && linha === 0 && (
            <div className="flex flex-col gap-4 px-(--margem) pt-1 pb-5">
              <div className="flex flex-col gap-3">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
              <Skeleton className="h-12 rounded-full" />
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export function Cardapio({ restaurante, temNotas }: { restaurante: Restaurante; temNotas: boolean }) {
  const lista = usePratos(restaurante.id)
  const itens = lista.data?.pages.flatMap((pagina) => pagina.items ?? []) ?? []
  const [parametros, setParametros] = useSearchParams()
  const { state } = useLocation()
  const aberto = parametros.get('prato') ?? itens[0]?.id
  const tituloId = useId()
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const listaRef = useRef<HTMLUListElement>(null)
  const estado: EstadoNovaVisita = { restaurante, veioDaPagina: true }

  function alternar(id: string) {
    const novos = new URLSearchParams(parametros)
    novos.set('prato', aberto === id ? nenhumAberto : id)
    setParametros(novos, { replace: true, preventScrollReset: true, state })
  }

  const erro = useErroDoBloco(lista)

  return (
    <section aria-labelledby={tituloId} className="flex flex-col gap-4">
      <h2 id={tituloId} ref={tituloRef} tabIndex={-1} className="text-[1.375rem] leading-tight font-bold tracking-tight">
        Cardápio da galera
      </h2>
      {Boolean(erro) && (
        <ErroDoBloco destinoRef={tituloRef} erro={erro} carregando={lista.isFetching} onTentarDeNovo={() => void lista.refetch()} />
      )}
      {lista.isSuccess && itens.length === 0 && (
        <p className="text-muted-foreground">Ninguém colocou um prato no cardápio ainda.</p>
      )}
      <Card className="divide-y divide-border overflow-visible">
        {lista.isPending && !erro && <EsqueletoDoCardapio comNotas={temNotas} />}
        {itens.length > 0 && (
          <ListaAgrupada ref={listaRef} className="rounded-none border-0 bg-transparent">
            {itens.map((prato) => (
              <li key={prato.id} className="first:rounded-t-2xl">
                <ItemDoCardapio
                  prato={prato}
                  restaurante={restaurante}
                  aberto={aberto === prato.id}
                  onAlternar={() => alternar(prato.id ?? '')}
                />
              </li>
            ))}
          </ListaAgrupada>
        )}
        <div className="flex flex-col gap-3 p-4 empty:hidden">
          <MostrarMais
            temMais={lista.hasNextPage && (!lista.isError || lista.isFetchNextPageError)}
            carregando={lista.isFetchingNextPage}
            erro={lista.isFetchNextPageError ? mensagemDoErro(lista.error) : undefined}
            ocorrenciaDoErro={lista.errorUpdatedAt}
            quantidade={itens.length}
            listaRef={listaRef}
            tituloRef={tituloRef}
            onCarregar={() => void lista.fetchNextPage()}
          />
        </div>
        <Link
          to="/nova-visita"
          state={estado}
          className="flex min-h-14 items-center gap-2.5 rounded-b-2xl px-(--margem) py-3 font-semibold text-brand-text transition-colors duration-200 first:rounded-t-2xl hover:bg-secondary focus-visible:-outline-offset-3"
        >
          <Plus aria-hidden="true" className="size-5 shrink-0" />
          Adicionar um prato ao cardápio
        </Link>
      </Card>
    </section>
  )
}
