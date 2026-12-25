import { useQueryClient } from '@tanstack/react-query'
import { PenLine } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { Link, useNavigationType } from 'react-router'
import { Button } from '@/components/ui/button'
import { CartaoDeVisita } from '@/components/ui/cartao-de-visita'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { ListaAgrupada } from '@/components/ui/lista-agrupada'
import { MostrarMais } from '@/components/ui/mostrar-mais'
import { ApiError, mensagemDoErro, mensagemLimite } from '@/lib/apiError'
import { chaveDoFeed } from '@/lib/feed'
import { focarSeContinuaDentro } from '@/lib/foco'
import { useListaPorCursor } from '@/lib/useListaPorCursor'
import { listarFeed } from './api'
import { useAtualizarFeed } from './useAtualizarFeed'
import { EsqueletoDoFeed } from './EsqueletoDoFeed'
import { useErroDoBloco } from '@/lib/useErroDoBloco'
import { Spinner } from '@/components/ui/spinner'

const validade = 30_000
const umaMeiaHora = 30 * 60_000
const semDados = (consulta: { state: { data: unknown } }) => consulta.state.data === undefined

function mensagemDoFeed(erro: unknown) {
  return erro instanceof ApiError && erro.status === 429 ? (erro.problem.detail ?? mensagemLimite) : mensagemDoErro(erro)
}

export function Feed() {
  const tituloId = useId()
  const secaoRef = useRef<HTMLElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const listaRef = useRef<HTMLUListElement>(null)
  const [recomecou, setRecomecou] = useState(false)
  const queryClient = useQueryClient()
  const tipoDeNavegacao = useNavigationType()

  useState(() => {
    const atualizadoEm = queryClient.getQueryState(chaveDoFeed)?.dataUpdatedAt
    if (tipoDeNavegacao !== 'POP' && atualizadoEm && Date.now() - atualizadoEm > validade) {
      queryClient.removeQueries({ queryKey: chaveDoFeed })
    }
  })

  const lista = useListaPorCursor(
    chaveDoFeed,
    listarFeed,
    () => {
      setRecomecou(true)
      focarSeContinuaDentro(secaoRef.current, tituloRef.current)
    },
    { staleTime: Infinity, gcTime: umaMeiaHora, refetchOnWindowFocus: false, refetchOnMount: false, refetchOnReconnect: semDados },
  )

  const erro = useErroDoBloco(lista)
  const atualizacao = useAtualizarFeed(lista, tituloRef)

  return (
    <section ref={secaoRef} aria-labelledby={tituloId} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id={tituloId} ref={tituloRef} tabIndex={-1} className="text-[1.375rem] leading-tight font-bold tracking-tight">
          Da sua mesa para a galera
        </h2>
        <span aria-live="polite" aria-atomic="true" data-slot="sinal-de-atualizacao" className="flex size-6 shrink-0 items-center justify-center text-muted-foreground">
          {atualizacao.atualizando && !atualizacao.erro && (
            <>
              <Spinner className="size-5" />
              <span className="sr-only">Atualizando o feed…</span>
            </>
          )}
        </span>
      </div>
      {Boolean(atualizacao.erro) && (
        <ErroDoBloco
          destinoRef={tituloRef}
          erro={atualizacao.erro}
          mensagem={mensagemDoFeed(atualizacao.erro)}
          carregando={atualizacao.atualizando}
          onTentarDeNovo={atualizacao.atualizar}
        />
      )}
      {lista.isPending && !erro && <EsqueletoDoFeed />}
      {Boolean(erro) && (
        <ErroDoBloco
          destinoRef={tituloRef}
          erro={erro}
          mensagem={mensagemDoFeed(erro)}
          carregando={lista.isFetching}
          onTentarDeNovo={() => void lista.refetch()}
        />
      )}
      {lista.isSuccess && lista.itens.length === 0 && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-muted-foreground">Nada por aqui ainda.</p>
          <Button asChild variant="outline">
            <Link to="/nova-visita">
              <PenLine aria-hidden="true" />
              Registrar visita
            </Link>
          </Button>
        </div>
      )}
      {lista.itens.length > 0 && (
        <ListaAgrupada ref={listaRef}>
          {lista.itens.map((visita) => (
            <li key={visita.id} className="first:rounded-t-2xl last:rounded-b-2xl">
              <CartaoDeVisita
                id={visita.id}
                autor={visita.author}
                restaurante={visita.restaurant}
                estrelas={visita.stars}
                comentario={visita.comment}
                pratos={visita.dishes}
                criadaEm={visita.createdAt}
              />
            </li>
          ))}
        </ListaAgrupada>
      )}
      <MostrarMais
        automatico={!recomecou && !atualizacao.atualizando}
        temMais={lista.hasNextPage && (!lista.isError || lista.isFetchNextPageError)}
        carregando={lista.isFetchingNextPage}
        erro={lista.isFetchNextPageError ? mensagemDoFeed(lista.error) : undefined}
        ocorrenciaDoErro={lista.errorUpdatedAt}
        quantidade={lista.itens.length}
        listaRef={listaRef}
        tituloRef={tituloRef}
        onCarregar={() => {
          setRecomecou(false)
          void lista.carregarMais()
        }}
      />
    </section>
  )
}
