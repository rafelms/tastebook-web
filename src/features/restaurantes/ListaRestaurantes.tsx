import { CircleAlert, Plus, Search } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { Alert } from '@/components/ui/alert'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Input } from '@/components/ui/input'
import { ListaAgrupada } from '@/components/ui/lista-agrupada'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { Esqueletos } from '@/components/ui/esqueletos'
import { MostrarMais } from '@/components/ui/mostrar-mais'
import { mensagemDoErro } from '@/lib/apiError'
import { focoContinuaEm } from '@/lib/foco'
import { normalizarTexto } from '@/lib/texto'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { useErroDoBloco } from '@/lib/useErroDoBloco'
import type { Restaurante, Situacao } from './api'
import { useListaDeRestaurantes, useSalvarRestaurante } from './hooks'
import { ItemRestaurante } from './ItemRestaurante'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'

const filtros: { rotulo: string; situacao?: Situacao }[] = [
  { rotulo: 'Todos' },
  { rotulo: 'Ativos', situacao: 'active' },
  { rotulo: 'Ocultos', situacao: 'hidden' },
]

const numero = new Intl.NumberFormat('pt-BR')
const coluna = 'mx-auto flex w-full max-w-[45rem] flex-col'

type ListaRestaurantesProps = {
  onAviso: (aviso: string) => void
  onSemPermissao: () => void
}

export function ListaRestaurantes({ onAviso, onSemPermissao }: ListaRestaurantesProps) {
  const [parametros, setParametros] = useSearchParams()
  const [texto, setTexto] = useState(parametros.get('q') ?? '')
  const busca = useDebouncedValue(texto.trim(), 300)
  const situacao = filtros.find((filtro) => filtro.situacao === parametros.get('status'))?.situacao
  const lista = useListaDeRestaurantes(busca, situacao, onSemPermissao)
  const ocultar = useSalvarRestaurante(onSemPermissao)
  const reativar = useSalvarRestaurante(onSemPermissao)
  const [paraOcultar, setParaOcultar] = useState<Restaurante>()
  const origemRef = useRef<HTMLElement>(null)
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const listaRef = useRef<HTMLUListElement>(null)
  const erro = useErroDoBloco(lista)
  const buscaId = useId()
  const [pedidosDeFoco, setPedidosDeFoco] = useState(0)

  const itens = lista.data?.pages.flatMap((pagina) => pagina.items ?? []) ?? []
  const total = lista.data?.pages.at(-1)?.totalItems ?? 0

  const devolverFoco = useCallback(() => {
    const origem = origemRef.current
    if (origem?.isConnected) {
      origem.focus()
      origem.scrollIntoView?.({ block: 'nearest' })
    } else {
      tituloRef.current?.focus()
    }
  }, [])

  useEffect(() => {
    if (pedidosDeFoco > 0 && focoContinuaEm(origemRef.current)) {
      devolverFoco()
    }
  }, [pedidosDeFoco, devolverFoco])

  useEffect(() => {
    if ((parametros.get('q') ?? '') === busca) {
      return
    }
    const novos = new URLSearchParams(parametros)
    if (busca) {
      novos.set('q', busca)
    } else {
      novos.delete('q')
    }
    setParametros(novos, { replace: true, preventScrollReset: true })
  }, [busca, parametros, setParametros])

  function filtrar(nova: Situacao | undefined) {
    const novos = new URLSearchParams(parametros)
    if (nova) {
      novos.set('status', nova)
    } else {
      novos.delete('status')
    }
    setParametros(novos, { replace: true, preventScrollReset: true })
  }

  function pedirOcultacao(restaurante: Restaurante, origem: HTMLElement) {
    if (reativar.isPending) {
      return
    }
    origemRef.current = origem
    ocultar.reset()
    reativar.reset()
    setParaOcultar(restaurante)
  }

  function confirmarOcultacao() {
    if (!paraOcultar?.id) {
      return
    }
    ocultar.mutate(
      { id: paraOcultar.id, dados: { status: 'hidden' } },
      {
        onSuccess: () => {
          setParaOcultar(undefined)
          onAviso('Restaurante ocultado.')
        },
      },
    )
  }

  function reativarRestaurante(restaurante: Restaurante, origem: HTMLElement) {
    if (!restaurante.id) {
      return
    }
    origemRef.current = origem
    const pedirFoco = () => setPedidosDeFoco((atual) => atual + 1)
    reativar.mutate(
      { id: restaurante.id, dados: { status: 'active' } },
      {
        onSuccess: () => {
          onAviso('Restaurante reativado.')
          pedirFoco()
        },
        onError: pedirFoco,
      },
    )
  }

  return (
    <div className="flex flex-col">
      <TopoColorido>
        <div className={cn(coluna, 'items-start gap-5 lg:pt-4')}>
          <h1 ref={tituloRef} tabIndex={-1} className="text-[length:min(2.625rem,11vw)] leading-[1.02] font-extrabold tracking-[-0.035em] wrap-anywhere lg:text-[length:min(3.5rem,calc((100vw-21rem)/7))]">
            Restaurantes
          </h1>
          <Button asChild variant="solido" className="min-h-13">
            <Link to="/equipe/restaurantes/novo" state={{ voltarPara: `?${parametros}` }}>
              <Plus aria-hidden="true" />
              Novo restaurante
            </Link>
          </Button>
          <div className="relative w-full">
            <label htmlFor={buscaId} className="sr-only">
              Buscar restaurante
            </label>
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-dica" />
            <Input
              id={buscaId}
              type="search"
              autoComplete="off"
              maxLength={120}
              placeholder="Buscar restaurante"
              className="h-13.5 rounded-full pr-5 pl-12"
              value={texto}
              onChange={(evento) => setTexto(normalizarTexto(evento.target.value))}
            />
          </div>
        </div>
      </TopoColorido>

      <div className={cn(coluna, 'gap-4 pt-6')}>
        <div role="group" aria-label="Filtrar por situação" className="flex flex-wrap gap-2">
          {filtros.map((filtro) => (
            <Chip key={filtro.rotulo} selected={filtro.situacao === situacao} onClick={() => filtrar(filtro.situacao)}>
              {filtro.rotulo}
            </Chip>
          ))}
        </div>

        {reativar.isError && (
          <Alert data-aviso-fixo role="alert" variant="destructive" className="sticky top-[max(0.5rem,env(safe-area-inset-top))] z-20">
            <CircleAlert aria-hidden="true" />
            <p>{mensagemDoErro(reativar.error)}</p>
          </Alert>
        )}

        <p aria-live="polite" className="px-1 text-[0.9375rem] text-muted-foreground empty:absolute">
          {itens.length > 0 && `${numero.format(total)} ${total === 1 ? 'restaurante' : 'restaurantes'}`}
        </p>

        {lista.isPending && !erro && <Esqueletos agrupado rotulo="Carregando restaurantes…" className="h-37.5" />}

        {Boolean(erro) && (
          <ErroDoBloco destinoRef={tituloRef} erro={erro} carregando={lista.isFetching} onTentarDeNovo={() => void lista.refetch()} />
        )}

        {lista.isSuccess && itens.length === 0 && (
          <p role="status" className="py-8 text-center text-muted-foreground">
            {busca || situacao ? 'Nenhum restaurante encontrado.' : 'Nada por aqui ainda.'}
          </p>
        )}

        {itens.length > 0 && (
          <ListaAgrupada ref={listaRef}>
            {itens.map((restaurante) => (
              <ItemRestaurante
                key={restaurante.id}
                restaurante={restaurante}
                voltarPara={`?${parametros}`}
                reativando={reativar.isPending && reativar.variables.id === restaurante.id}
                bloqueado={reativar.isPending && reativar.variables.id !== restaurante.id}
                onOcultar={pedirOcultacao}
                onReativar={reativarRestaurante}
              />
            ))}
          </ListaAgrupada>
        )}

        <MostrarMais
          key={`${busca}|${situacao}`}
          temMais={lista.hasNextPage && (!lista.isError || lista.isFetchNextPageError)}
          carregando={lista.isFetchingNextPage}
          erro={lista.isFetchNextPageError ? mensagemDoErro(lista.error) : undefined}
          ocorrenciaDoErro={lista.errorUpdatedAt}
          quantidade={itens.length}
          listaRef={listaRef}
          tituloRef={tituloRef}
          onCarregar={() => void lista.fetchNextPage()}
        />

        <AlertDialog open={paraOcultar !== undefined} onOpenChange={(aberto) => !aberto && !ocultar.isPending && setParaOcultar(undefined)}>
          <AlertDialogContent
            onCloseAutoFocus={(evento) => {
              evento.preventDefault()
              devolverFoco()
            }}
          >
            <AlertDialogTitle>Ocultar {paraOcultar?.name}?</AlertDialogTitle>
            <AlertDialogDescription>Ele deixa de aparecer para as pessoas. Você pode reativar depois.</AlertDialogDescription>
            {ocultar.isError && (
              <Alert role="alert" variant="destructive">
                <CircleAlert aria-hidden="true" />
                <p>{mensagemDoErro(ocultar.error)}</p>
              </Alert>
            )}
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <AlertDialogCancel asChild>
                <Button variant="outline" disabled={ocultar.isPending}>
                  Cancelar
                </Button>
              </AlertDialogCancel>
              <Button onClick={confirmarOcultacao} aria-disabled={ocultar.isPending || undefined}>
                {ocultar.isPending && <Spinner />}
                {ocultar.isPending ? 'Ocultando…' : 'Ocultar'}
              </Button>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  )
}
