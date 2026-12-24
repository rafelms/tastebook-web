import { Search } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { Link, useNavigationType, useSearchParams } from 'react-router'
import { Card } from '@/components/ui/card'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Esqueletos } from '@/components/ui/esqueletos'
import { Input } from '@/components/ui/input'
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

function ResultadoDaBusca({ restaurante }: { restaurante: ResumoDoRestaurante }) {
  const detalhes = [restaurante.cuisine?.name, restaurante.neighborhood, restaurante.city && nomeDaCidade(restaurante.city)]

  return (
    <Card asChild>
      <article className="relative flex items-center gap-3 p-4 transition-colors duration-200 hover:bg-secondary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring">
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <h2 className="text-lg font-bold wrap-anywhere">
            <Link to={`/r/${restaurante.id}`} className="after:absolute after:inset-0 focus-visible:outline-none">
              {restaurante.name}
            </Link>
          </h2>
          <p className="text-sm wrap-anywhere text-muted-foreground">{detalhes.filter(Boolean).join(' · ')}</p>
          <p className="text-sm text-muted-foreground">
            {restaurante.rating == null ? 'Sem avaliações' : contar(restaurante.ratingCount ?? 0, 'avaliação', 'avaliações')}
          </p>
        </div>
        {restaurante.rating != null && (
          <p className="text-2xl font-bold text-sage-text">
            <span className="sr-only">Nota </span>
            {formatDecimos(restaurante.rating)}
          </p>
        )}
      </article>
    </Card>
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
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 ref={tituloRef} tabIndex={-1} className="text-3xl font-bold tracking-tight">
        Buscar
      </h1>
      <search className="relative">
        <label htmlFor={campoId} className="sr-only">
          Buscar restaurante
        </label>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={campoRef}
          id={campoId}
          type="search"
          autoComplete="off"
          maxLength={120}
          placeholder="Buscar restaurante"
          className="pl-12"
          value={texto}
          onChange={(evento) => setTexto(normalizarTexto(evento.target.value))}
        />
      </search>

      <p aria-live="polite" className={cn('min-h-5 text-sm text-muted-foreground', !podeBuscar && 'empty:absolute empty:min-h-0')}>
        {podeBuscar && itens.length > 0 && contar(total, 'restaurante', 'restaurantes')}
      </p>

      {!podeBuscar && <p className="py-8 text-center text-muted-foreground">Digite 2 letras ou mais do nome ou do bairro.</p>}
      {podeBuscar && lista.isPending && !erro && <Esqueletos rotulo="Buscando restaurantes…" className="h-27.5" />}
      {podeBuscar && Boolean(erro) && (
        <ErroDoBloco destinoRef={tituloRef} erro={erro} carregando={lista.isFetching} onTentarDeNovo={() => void lista.refetch()} />
      )}
      {podeBuscar && lista.isSuccess && itens.length === 0 && (
        <p role="status" className="py-8 text-center text-muted-foreground">
          Nenhum restaurante encontrado.
        </p>
      )}
      {podeBuscar && itens.length > 0 && (
        <ul ref={listaRef} className="flex flex-col gap-3">
          {itens.map((restaurante) => (
            <li key={restaurante.id} className="rounded-2xl">
              <ResultadoDaBusca restaurante={restaurante} />
            </li>
          ))}
        </ul>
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
  )
}
