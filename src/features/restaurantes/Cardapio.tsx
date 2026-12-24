import { ChevronDown, Plus } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Esqueletos } from '@/components/ui/esqueletos'
import { LinkDePessoa } from '@/components/ui/link-de-pessoa'
import { MostrarMais } from '@/components/ui/mostrar-mais'
import { TextoLongo } from '@/components/ui/texto-longo'
import { mensagemDoErro } from '@/lib/apiError'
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
    <div ref={painelRef} className="flex flex-col gap-4 px-4 pt-1 pb-4">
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
            <li key={avaliacao.id} className="flex gap-3 border-t border-border pt-3">
              <Avatar nome={nomeDaPessoa(avaliacao.author)} cor={avaliacao.author?.avatarColor ?? undefined} />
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
      <Button asChild variant="outline">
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
    <Card asChild>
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
            className="flex w-full cursor-pointer flex-col gap-2.5 rounded-2xl p-4 text-left focus-visible:-outline-offset-3"
          >
            <span className="flex w-full items-center gap-3">
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="leading-6 font-semibold wrap-anywhere">{prato.name}</span>
                <span className="text-sm wrap-anywhere text-muted-foreground">{resumoDoPrato(prato)}</span>
              </span>
              {prato.rating != null && (
                <span className="text-2xl font-bold text-sage-text">
                  <span className="sr-only">Nota </span>
                  {formatDecimos(prato.rating)}
                </span>
              )}
              <ChevronDown aria-hidden="true" className={cn('size-5 shrink-0 transition-transform duration-200', aberto && 'rotate-180')} />
            </span>
            {prato.rating != null && (
              <span aria-hidden="true" className="block h-2 w-full rounded-full bg-secondary">
                <span className="block h-2 rounded-full bg-sage" style={{ width: `${prato.rating}%` }} />
              </span>
            )}
          </button>
        </h3>
        {aberto && (
          <div id={painelId}>
            <Avaliacoes prato={prato} restaurante={restaurante} />
          </div>
        )}
      </article>
    </Card>
  )
}

export function Cardapio({ restaurante }: { restaurante: Restaurante }) {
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
    <section aria-labelledby={tituloId} className="flex flex-col gap-3">
      <h2 id={tituloId} ref={tituloRef} tabIndex={-1} className="text-xl font-bold">
        Cardápio da galera
      </h2>
      {lista.isPending && !erro && <Esqueletos rotulo="Carregando o cardápio…" />}
      {Boolean(erro) && (
        <ErroDoBloco destinoRef={tituloRef} erro={erro} carregando={lista.isFetching} onTentarDeNovo={() => void lista.refetch()} />
      )}
      {lista.isSuccess && itens.length === 0 && (
        <p className="text-muted-foreground">Ninguém colocou um prato no cardápio ainda.</p>
      )}
      {itens.length > 0 && (
        <ul ref={listaRef} className="flex flex-col gap-3">
          {itens.map((prato) => (
            <li key={prato.id} className="rounded-2xl">
              <ItemDoCardapio
                prato={prato}
                restaurante={restaurante}
                aberto={aberto === prato.id}
                onAlternar={() => alternar(prato.id ?? '')}
              />
            </li>
          ))}
        </ul>
      )}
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
      <Button asChild variant="outline">
        <Link to="/nova-visita" state={estado}>
          <Plus aria-hidden="true" />
          Adicionar um prato ao cardápio
        </Link>
      </Button>
    </section>
  )
}
