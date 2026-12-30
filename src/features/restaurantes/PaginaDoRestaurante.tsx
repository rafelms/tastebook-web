import { ExternalLink, MapPin, Plus } from 'lucide-react'
import { useEffect, useRef, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router'
import { TelaCheia } from '@/components/layout/TelaCheia'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { Button } from '@/components/ui/button'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Stars } from '@/components/ui/stars'
import { Voltar } from '@/components/ui/voltar'
import { ApiError } from '@/lib/apiError'
import { nomeDaCidade } from '@/lib/cidades'
import { formatarCep } from '@/lib/cep'
import { formatDecimos } from '@/lib/format'
import type { EstadoNovaVisita } from '@/lib/novaVisita'
import type { DetalheDoRestaurante } from '@/lib/restaurantes'
import { cn } from '@/lib/utils'
import { Cardapio } from './Cardapio'
import { EsqueletoDoConteudo, EsqueletoDoTopo } from './EsqueletoDoRestaurante'
import { classeDaNota, classeDoRegistrar, formaDoRestaurante, grideDoConteudo, grideDoTopo, paginaDoRestaurante } from './formato'
import { linkDoGoogleMaps } from './googleMaps'
import { useRestaurante } from './hooks'
import { contar } from './notas'
import { useErroDoBloco } from '@/lib/useErroDoBloco'

function RestauranteNaoEncontrado({ tituloRef }: { tituloRef: RefObject<HTMLHeadingElement | null> }) {
  return (
    <TelaCheia titulo="Restaurante não encontrado" tituloRef={tituloRef} mensagem="Ele pode ter saído do Tastebook.">
      <Button asChild variant="solido" className="min-h-13.5">
        <Link to="/buscar">Buscar restaurante</Link>
      </Button>
    </TelaCheia>
  )
}

function NotaDoRestaurante({ restaurante }: { restaurante: DetalheDoRestaurante }) {
  const nota = restaurante.rating

  return (
    <section aria-label="Nota do restaurante" className={cn('flex flex-wrap items-end gap-x-3 gap-y-6', classeDaNota)}>
      {nota == null ? (
        <p>Sem avaliações ainda.</p>
      ) : (
        <>
          <p className="text-[length:min(clamp(min(5.5rem,28vw),36vw,min(8.5rem,42.5vw)),44cqw)] leading-[0.95] font-extrabold tracking-[-0.05em] lado:text-[10.5rem]">
            {formatDecimos(nota)}
          </p>
          <div className="flex min-w-28 flex-1 flex-col gap-1.5 pb-2 lado:max-w-36">
            <Stars nota={Math.round(nota / 20)} semNumero naCorDoTexto />
            <p className="text-sm leading-snug">
              Média de {contar(restaurante.ratingCount ?? 0, 'avaliação de prato', 'avaliações de pratos')}
            </p>
          </div>
        </>
      )}
    </section>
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

  const carregando = !restaurante && !erroVisivel
  const resumo = { id, nome: restaurante?.name ?? '' }
  const estado: EstadoNovaVisita = { restaurante: resumo, veioDaPagina: true }
  const endereco = [restaurante?.address, restaurante?.city && nomeDaCidade(restaurante.city)].filter(Boolean).join(', ')
  const cep = restaurante?.postalCode ? formatarCep(restaurante.postalCode) : undefined

  return (
    <div className={paginaDoRestaurante}>
      {carregando && (
        <h1 ref={tituloRef} tabIndex={-1} className="sr-only">
          Restaurante
        </h1>
      )}
      <TopoColorido comVoltar classeDaForma={formaDoRestaurante}>
        <div className={grideDoTopo}>
          <Voltar padrao="/buscar" />
          {restaurante ? (
            <>
              <header className="flex min-w-0 flex-col gap-1.5 lado:col-start-1">
                <h1
                  ref={tituloRef}
                  tabIndex={-1}
                  className="text-[length:min(2.25rem,12vw)] leading-tight font-extrabold tracking-[-0.03em] wrap-anywhere lg:text-5xl"
                >
                  {restaurante.name}
                </h1>
                <p className="wrap-anywhere">{[restaurante.cuisine?.name, restaurante.neighborhood].filter(Boolean).join(' · ')}</p>
                <p className="flex items-start gap-1.5 text-sm">
                  <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                  <span className="min-w-0 wrap-anywhere">
                    {endereco}
                    {cep && (
                      <>
                        {endereco && ', '}
                        <span className="whitespace-nowrap">CEP {cep}</span>
                      </>
                    )}
                  </span>
                </p>
                <Button asChild variant="contornoNoTopo" size="sm" className="mt-0.5 self-start">
                  <a href={linkDoGoogleMaps(restaurante)} target="_blank" rel="noopener noreferrer">
                    Abrir no Google Maps{' '}
                    <span className="sr-only">(abre em nova aba)</span>
                    <ExternalLink aria-hidden="true" />
                  </a>
                </Button>
              </header>
              <NotaDoRestaurante restaurante={restaurante} />
              <Button asChild variant="solido" className={classeDoRegistrar}>
                <Link to="/nova-visita" state={estado}>
                  <Plus aria-hidden="true" />
                  Registrar visita
                </Link>
              </Button>
            </>
          ) : erroVisivel ? (
            <h1 ref={tituloRef} tabIndex={-1} className="text-[length:min(2.25rem,12vw)] leading-tight font-extrabold tracking-[-0.03em] lado:col-start-1">
              Restaurante
            </h1>
          ) : (
            <EsqueletoDoTopo />
          )}
        </div>
      </TopoColorido>
      {restaurante ? (
        <div className={grideDoConteudo}>
          <div className="min-w-0">
            <Cardapio restaurante={resumo} temNotas={(restaurante.ratingCount ?? 0) > 0} />
          </div>
          <div className="min-w-0">{aoLado}</div>
        </div>
      ) : erroVisivel ? (
        <div className="mx-auto w-full max-w-xl">
          <ErroDoBloco
            destinoRef={tituloRef}
            erro={erroVisivel}
            carregando={consulta.isFetching}
            onTentarDeNovo={() => {
              retomarFocoRef.current = document.activeElement !== document.body
              void consulta.refetch()
            }}
          />
        </div>
      ) : (
        <EsqueletoDoConteudo />
      )}
    </div>
  )
}
