import { MapPin, Plus, UtensilsCrossed } from 'lucide-react'
import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Stars } from '@/components/ui/stars'
import { Voltar } from '@/components/ui/voltar'
import { ApiError } from '@/lib/apiError'
import { nomeDaCidade } from '@/lib/cidades'
import { formatDecimos } from '@/lib/format'
import type { EstadoNovaVisita } from '@/lib/novaVisita'
import type { DetalheDoRestaurante } from '@/lib/restaurantes'
import { cn } from '@/lib/utils'
import { Cardapio } from './Cardapio'
import { EsqueletoDoRestaurante } from './EsqueletoDoRestaurante'
import { useRestaurante } from './hooks'
import { contar } from './notas'
import { useErroDoBloco } from '@/lib/useErroDoBloco'

function RestauranteNaoEncontrado({ tituloRef }: { tituloRef: RefObject<HTMLHeadingElement | null> }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <UtensilsCrossed aria-hidden="true" className="size-14 text-brand" />
      <h1 ref={tituloRef} tabIndex={-1} className="text-3xl font-bold tracking-tight">
        Restaurante não encontrado
      </h1>
      <p className="text-muted-foreground">Ele pode ter saído do Tastebook.</p>
      <Button asChild variant="outline">
        <Link to="/buscar">Buscar restaurante</Link>
      </Button>
    </div>
  )
}

function NotaDoRestaurante({ restaurante }: { restaurante: DetalheDoRestaurante }) {
  const nota = restaurante.rating

  return (
    <Card asChild>
      <section aria-label="Nota do restaurante" className="flex items-center gap-5 p-5">
        {nota == null ? (
          <p className="text-muted-foreground">Sem avaliações ainda.</p>
        ) : (
          <>
            <p className="text-6xl leading-none font-extrabold tracking-tight">{formatDecimos(nota)}</p>
            <div className="flex flex-col gap-1.5">
              <Stars nota={Math.round(nota / 20)} semNumero />
              <p className="text-sm text-muted-foreground">
                Média de {contar(restaurante.ratingCount ?? 0, 'avaliação de prato', 'avaliações de pratos')}
              </p>
            </div>
          </>
        )}
      </section>
    </Card>
  )
}

export function PaginaDoRestaurante({ id, aoLado }: { id: string; aoLado: ReactNode }) {
  const consulta = useRestaurante(id)
  const { data: restaurante, error } = consulta
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const retomarFocoRef = useRef(false)

  const naoExiste = error instanceof ApiError && (error.status === 404 || error.status === 400)

  useEffect(() => {
    if (retomarFocoRef.current && (restaurante || naoExiste)) {
      retomarFocoRef.current = false
      if (document.activeElement === document.body) {
        tituloRef.current?.focus()
      }
    }
  }, [restaurante, naoExiste])

  const erroVisivel = useErroDoBloco(consulta)

  if (naoExiste) {
    return <RestauranteNaoEncontrado tituloRef={tituloRef} />
  }
  if (!restaurante) {
    return (
      <div className={cn('mx-auto flex w-full max-w-xl flex-col gap-6', !erroVisivel && 'xl:max-w-5xl')}>
        <Voltar padrao="/buscar" />
        {erroVisivel ? (
          <>
            <h1 ref={tituloRef} tabIndex={-1} className="text-3xl font-bold tracking-tight">
              Restaurante
            </h1>
            <ErroDoBloco
              destinoRef={tituloRef}
              erro={erroVisivel}
              carregando={consulta.isFetching}
              onTentarDeNovo={() => {
                retomarFocoRef.current = document.activeElement !== document.body
                void consulta.refetch()
              }}
            />
          </>
        ) : (
          <>
            <h1 ref={tituloRef} tabIndex={-1} className="sr-only">
              Restaurante
            </h1>
            <EsqueletoDoRestaurante />
          </>
        )}
      </div>
    )
  }

  const resumo = { id, nome: restaurante.name ?? '' }
  const estado: EstadoNovaVisita = { restaurante: resumo, veioDaPagina: true }
  const endereco = [restaurante.address, restaurante.city && nomeDaCidade(restaurante.city)]

  return (
    <div className="mx-auto grid w-full max-w-xl grid-cols-1 gap-6 xl:max-w-5xl xl:grid-cols-[minmax(0,1fr)_20rem] xl:grid-rows-[auto_1fr] xl:gap-x-10">
      <div className="flex min-w-0 flex-col gap-6 xl:col-start-1 xl:row-start-1">
        <Voltar padrao="/buscar" />
        <header className="flex flex-col gap-1.5">
          <h1 ref={tituloRef} tabIndex={-1} className="text-3xl leading-tight font-bold tracking-tight wrap-anywhere">
            {restaurante.name}
          </h1>
          <p className="wrap-anywhere">{[restaurante.cuisine?.name, restaurante.neighborhood].filter(Boolean).join(' · ')}</p>
          <p className="flex items-start gap-1.5 text-sm text-muted-foreground">
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span className="min-w-0 wrap-anywhere">{endereco.filter(Boolean).join(', ')}</span>
          </p>
        </header>
        <NotaDoRestaurante restaurante={restaurante} />
      </div>
      <Button asChild size="lg" className="xl:col-start-2 xl:row-start-1 xl:mt-17 xl:self-start">
        <Link to="/nova-visita" state={estado}>
          <Plus aria-hidden="true" />
          Registrar visita
        </Link>
      </Button>
      <div className="min-w-0 xl:col-start-1 xl:row-start-2">
        <Cardapio restaurante={resumo} />
      </div>
      <div className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:mt-39">{aoLado}</div>
    </div>
  )
}
