import { useId, useRef } from 'react'
import { CartaoDeVisita } from '@/components/ui/cartao-de-visita'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Esqueletos } from '@/components/ui/esqueletos'
import { ListaAgrupada } from '@/components/ui/lista-agrupada'
import { MostrarMais } from '@/components/ui/mostrar-mais'
import { mensagemDoErro } from '@/lib/apiError'
import { focarSeContinuaDentro } from '@/lib/foco'
import { useListaPorCursor } from '@/lib/useListaPorCursor'
import { listarVisitasDoRestaurante } from './api'
import { chavesVisitas } from './hooks'
import { useErroDoBloco } from '@/lib/useErroDoBloco'

export function QuemJaFoi({ restauranteId }: { restauranteId: string }) {
  const tituloId = useId()
  const secaoRef = useRef<HTMLElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const lista = useListaPorCursor(
    chavesVisitas.doRestaurante(restauranteId),
    (cursor) => listarVisitasDoRestaurante(restauranteId, cursor),
    () => focarSeContinuaDentro(secaoRef.current, tituloRef.current),
  )
  const listaRef = useRef<HTMLUListElement>(null)

  const erro = useErroDoBloco(lista)

  return (
    <section ref={secaoRef} aria-labelledby={tituloId} className="flex flex-col gap-3">
      <h2 id={tituloId} ref={tituloRef} tabIndex={-1} className="text-[1.375rem] leading-tight font-bold tracking-tight">
        Quem já foi
      </h2>
      {lista.isPending && !erro && <Esqueletos rotulo="Carregando visitas…" className="h-32" />}
      {Boolean(erro) && (
        <ErroDoBloco destinoRef={tituloRef} erro={erro} carregando={lista.isFetching} onTentarDeNovo={() => void lista.refetch()} />
      )}
      {lista.isSuccess && lista.itens.length === 0 && <p className="text-muted-foreground">Seja o primeiro a ir.</p>}
      {lista.itens.length > 0 && (
        <ListaAgrupada ref={listaRef}>
          {lista.itens.map((visita) => (
            <li key={visita.id} className="first:rounded-t-2xl last:rounded-b-2xl">
              <CartaoDeVisita
                id={visita.id}
                autor={visita.author}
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
        rotulo="Ver mais visitas"
        temMais={lista.hasNextPage && (!lista.isError || lista.isFetchNextPageError)}
        carregando={lista.isFetchingNextPage}
        erro={lista.isFetchNextPageError ? mensagemDoErro(lista.error) : undefined}
        ocorrenciaDoErro={lista.errorUpdatedAt}
        quantidade={lista.itens.length}
        listaRef={listaRef}
        tituloRef={tituloRef}
        onCarregar={() => void lista.carregarMais()}
      />
    </section>
  )
}
