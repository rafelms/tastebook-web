import { useInfiniteQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { MostrarMais } from '@/components/ui/mostrar-mais'
import { mensagemDoErro } from '@/lib/apiError'
import { buscarRestaurantes, chavesDoRestaurante, detalhesDoRestaurante } from '@/lib/restaurantes'
import { normalizarTexto } from '@/lib/texto'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { mantendoAPaginaComErro } from '@/lib/consultas'
import { useErroDoBloco } from '@/lib/useErroDoBloco'

export type RestauranteEscolhido = { id: string; nome: string; detalhes?: string }

function Busca({ campoRef, tituloRef, erro, onEscolher }: {
  campoRef: RefObject<HTMLInputElement | null>
  tituloRef: RefObject<HTMLHeadingElement | null>
  erro?: string
  onEscolher: (restaurante: RestauranteEscolhido) => void
}) {
  const [texto, setTexto] = useState('')
  const termo = useDebouncedValue(texto.trim(), 300)
  const podeBuscar = termo.length >= 2 && texto.trim().length >= 2
  const lista = useInfiniteQuery({
    queryKey: chavesDoRestaurante.busca(termo),
    queryFn: ({ pageParam }) => buscarRestaurantes(termo, pageParam),
    initialPageParam: 0,
    getNextPageParam: (ultima) => ((ultima.page ?? 0) + 1 < (ultima.totalPages ?? 0) ? (ultima.page ?? 0) + 1 : undefined),
    enabled: podeBuscar,
    retry: false,
    ...mantendoAPaginaComErro,
  })
  const itens = lista.data?.pages.flatMap((pagina) => pagina.items ?? []) ?? []
  const campoId = useId()
  const erroId = useId()
  const listaRef = useRef<HTMLUListElement>(null)
  const erroDaBusca = useErroDoBloco(lista)

  return (
    <div data-slot="field" className="flex flex-col gap-2">
      <label htmlFor={campoId} className="text-sm text-muted-foreground">
        Busque pelo nome ou bairro
      </label>
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={campoRef}
          id={campoId}
          type="search"
          autoComplete="off"
          maxLength={120}
          className="pl-12"
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? erroId : undefined}
          value={texto}
          onChange={(evento) => setTexto(normalizarTexto(evento.target.value))}
        />
      </div>
      <FieldError id={erroId}>{erro}</FieldError>
      {!podeBuscar && <p className="text-sm text-muted-foreground">Digite 2 letras ou mais do nome ou do bairro.</p>}
      {podeBuscar && lista.isPending && !erroDaBusca && (
        <p role="status" className="text-sm text-muted-foreground">
          Buscando restaurantes…
        </p>
      )}
      {podeBuscar && Boolean(erroDaBusca) && (
        <ErroDoBloco destinoRef={tituloRef} erro={erroDaBusca} carregando={lista.isFetching} onTentarDeNovo={() => void lista.refetch()} />
      )}
      {podeBuscar && lista.isSuccess && itens.length === 0 && (
        <p role="status" className="text-muted-foreground">
          Nenhum restaurante encontrado. Confira o nome.
        </p>
      )}
      {podeBuscar && itens.length > 0 && (
        <Card className="border-input p-1">
          <ul ref={listaRef} aria-label="Restaurantes encontrados">
            {itens.map((restaurante) => (
              <li key={restaurante.id} className="rounded-xl">
                <button
                  type="button"
                  onClick={() =>
                    onEscolher({
                      id: restaurante.id ?? '',
                      nome: restaurante.name ?? '',
                      detalhes: detalhesDoRestaurante(restaurante),
                    })
                  }
                  className="flex min-h-14 w-full cursor-pointer flex-col justify-center rounded-xl px-3.5 py-1.5 text-left wrap-anywhere transition-colors duration-200 hover:bg-secondary"
                >
                  <span className="font-semibold">{restaurante.name}</span>
                  <span className="text-sm text-muted-foreground">{detalhesDoRestaurante(restaurante)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {podeBuscar && (
        <MostrarMais
          key={termo}
          temMais={lista.hasNextPage && (!lista.isError || lista.isFetchNextPageError)}
          carregando={lista.isFetchingNextPage}
          erro={lista.isFetchNextPageError ? mensagemDoErro(lista.error) : undefined}
          ocorrenciaDoErro={lista.errorUpdatedAt}
          quantidade={itens.length}
          listaRef={listaRef}
          tituloRef={campoRef}
          onCarregar={() => void lista.fetchNextPage()}
        />
      )}
    </div>
  )
}

type EscolhaDoRestauranteProps = {
  escolhido: RestauranteEscolhido | null
  aviso?: string
  erro?: string
  campoRef: RefObject<HTMLInputElement | null>
  onEscolher: (restaurante: RestauranteEscolhido) => void
  onTrocar: () => void
}

export function EscolhaDoRestaurante({ escolhido, aviso, erro, campoRef, onEscolher, onTrocar }: EscolhaDoRestauranteProps) {
  const tituloId = useId()
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const trocarRef = useRef<HTMLButtonElement>(null)
  const erroId = `${tituloId}-erro`
  const focar = useRef<'campo' | 'trocar' | null>(null)

  useEffect(() => {
    if (focar.current === 'campo') {
      campoRef.current?.focus()
    } else if (focar.current === 'trocar') {
      trocarRef.current?.focus()
    }
    focar.current = null
  }, [escolhido?.id, campoRef])

  return (
    <section data-slot="field" aria-labelledby={tituloId} className="flex flex-col gap-2">
      <h2 ref={tituloRef} id={tituloId} tabIndex={-1} className="font-semibold">
        Onde você comeu?
      </h2>
      <p role="status" className="self-start rounded-lg bg-card px-3 py-2 text-sm font-medium text-destructive empty:absolute empty:p-0">
        {aviso}
      </p>
      {escolhido && (
        <FieldError id={erroId} className="self-start rounded-lg bg-card px-3 py-2">
          {erro}
        </FieldError>
      )}
      {escolhido ? (
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 wrap-anywhere">
            <p className="text-2xl leading-tight font-bold tracking-tight">{escolhido.nome}</p>
            {escolhido.detalhes && <p className="text-sm">{escolhido.detalhes}</p>}
          </div>
          <Button
            ref={trocarRef}
            type="button"
            variant="solido"
            size="sm"
            data-invalido={erro ? true : undefined}
            aria-describedby={erro ? erroId : undefined}
            onClick={() => {
              focar.current = 'campo'
              onTrocar()
            }}
          >
            Trocar
          </Button>
        </div>
      ) : (
        <Card className="overflow-visible p-4">
          <Busca
            campoRef={campoRef}
            tituloRef={tituloRef}
            erro={erro}
            onEscolher={(restaurante) => {
              focar.current = 'trocar'
              onEscolher(restaurante)
            }}
          />
        </Card>
      )}
    </section>
  )
}
