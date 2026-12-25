import { Search } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigationType, useSearchParams } from 'react-router'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Esqueletos } from '@/components/ui/esqueletos'
import { Input } from '@/components/ui/input'
import { ListaAgrupada } from '@/components/ui/lista-agrupada'
import { MostrarMais } from '@/components/ui/mostrar-mais'
import { mensagemDoErro } from '@/lib/apiError'
import { nomeDaCidade } from '@/lib/cidades'
import { formatDecimos } from '@/lib/format'
import type { ResumoDoRestaurante } from '@/lib/restaurantes'
import { normalizarTexto } from '@/lib/texto'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { useBuscaDeRestaurantes } from './hooks'
import { contar } from './notas'
import { useErroDoBloco } from '@/lib/useErroDoBloco'
import { cn } from '@/lib/utils'

const minimoDeLetras = 2
const coluna = 'mx-auto flex w-full max-w-[45rem] flex-col'

function ResultadoDaBusca({ restaurante }: { restaurante: ResumoDoRestaurante }) {
  const detalhes = [restaurante.cuisine?.name, restaurante.neighborhood, restaurante.city && nomeDaCidade(restaurante.city)]

  return (
    <article className="relative flex items-center gap-4 rounded-[inherit] px-(--margem) py-4.5 transition-colors duration-200 hover:bg-secondary has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-ring">
      <div className="min-w-0 flex-1">
        <h2 className="text-lg font-semibold wrap-anywhere">
          <Link to={`/r/${restaurante.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
            {restaurante.name}
          </Link>
        </h2>
        <p className="mt-0.5 text-[0.9375rem] wrap-anywhere text-muted-foreground">{detalhes.filter(Boolean).join(' · ')}</p>
        <p className="text-sm text-muted-foreground">
          {restaurante.rating == null ? 'Sem avaliações' : contar(restaurante.ratingCount ?? 0, 'avaliação', 'avaliações')}
        </p>
      </div>
      {restaurante.rating != null && (
        <p className="text-[length:min(2rem,12vw)] leading-none font-extrabold tracking-[-0.04em] text-sage-text tabular-nums">
          <span className="sr-only">Nota </span>
          {formatDecimos(restaurante.rating)}
        </p>
      )}
    </article>
  )
}

export function BuscaRestaurantes() {
  const [parametros, setParametros] = useSearchParams()
  const [texto, setTexto] = useState(parametros.get('q') ?? '')
  const termo = useDebouncedValue(texto.trim(), 300)
  const podeBuscar = termo.length >= minimoDeLetras && texto.trim().length >= minimoDeLetras
  const lista = useBuscaDeRestaurantes(termo, podeBuscar)
  const itens = lista.data?.pages.flatMap((pagina) => pagina.items ?? []) ?? []
  const total = lista.data?.pages.at(-1)?.totalItems ?? 0
  const campoId = useId()
  const campoRef = useRef<HTMLInputElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const listaRef = useRef<HTMLUListElement>(null)
  const tipoDeNavegacao = useNavigationType()
  const [abertaAgora] = useState(() => tipoDeNavegacao === 'PUSH')

  useEffect(() => {
    if (abertaAgora) {
      campoRef.current?.focus({ preventScroll: true })
    }
  }, [abertaAgora])

  useEffect(() => {
    if ((parametros.get('q') ?? '') === termo) {
      return
    }
    const novos = new URLSearchParams(parametros)
    if (termo) {
      novos.set('q', termo)
    } else {
      novos.delete('q')
    }
    setParametros(novos, { replace: true, preventScrollReset: true })
  }, [termo, parametros, setParametros])

  const erro = useErroDoBloco(lista)

  return (
    <div className="flex flex-col">
      <TopoColorido>
        <div className={cn(coluna, 'gap-6 lg:pt-4')}>
          <h1 ref={tituloRef} tabIndex={-1} className="text-[length:min(2.625rem,12vw)] leading-[1.02] font-extrabold tracking-[-0.035em] lg:text-[3.5rem]">
            Buscar
          </h1>
          <search className="relative">
            <label htmlFor={campoId} className="sr-only">
              Buscar restaurante
            </label>
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-dica" />
            <Input
              ref={campoRef}
              id={campoId}
              type="search"
              autoComplete="off"
              maxLength={120}
              placeholder="Buscar restaurante"
              className="h-13.5 rounded-full pr-5 pl-12"
              value={texto}
              onChange={(evento) => setTexto(normalizarTexto(evento.target.value))}
            />
          </search>
        </div>
      </TopoColorido>

      <div className={cn(coluna, 'gap-3 pt-6')}>
        <p aria-live="polite" className={cn('min-h-6 px-1 text-[0.9375rem] leading-6 text-muted-foreground', !podeBuscar && 'empty:absolute empty:min-h-0')}>
          {podeBuscar && itens.length > 0 && contar(total, 'restaurante', 'restaurantes')}
        </p>

        {!podeBuscar && <p className="py-8 text-center text-muted-foreground">Digite 2 letras ou mais do nome ou do bairro.</p>}
        {podeBuscar && lista.isPending && !erro && <Esqueletos agrupado rotulo="Buscando restaurantes…" className="h-27" />}
        {podeBuscar && Boolean(erro) && (
          <ErroDoBloco destinoRef={tituloRef} erro={erro} carregando={lista.isFetching} onTentarDeNovo={() => void lista.refetch()} />
        )}
        {podeBuscar && lista.isSuccess && itens.length === 0 && (
          <p role="status" className="py-8 text-center text-muted-foreground">
            Nenhum restaurante encontrado.
          </p>
        )}
        {podeBuscar && itens.length > 0 && (
          <ListaAgrupada ref={listaRef}>
            {itens.map((restaurante) => (
              <li key={restaurante.id} className="first:rounded-t-2xl last:rounded-b-2xl focus-visible:-outline-offset-3">
                <ResultadoDaBusca restaurante={restaurante} />
              </li>
            ))}
          </ListaAgrupada>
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
            tituloRef={tituloRef}
            onCarregar={() => void lista.fetchNextPage()}
          />
        )}
      </div>
    </div>
  )
}
