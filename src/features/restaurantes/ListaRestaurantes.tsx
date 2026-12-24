import { CircleAlert, LoaderCircle, Plus, Search } from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Alert } from '@/components/ui/alert'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Chip } from '@/components/ui/chip'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { mensagemDoErro } from '@/lib/apiError'
import { normalizarTexto } from '@/lib/texto'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import type { Restaurante, Situacao } from './api'
import { useListaDeRestaurantes, useSalvarRestaurante } from './hooks'
import { ItemRestaurante } from './ItemRestaurante'

const filtros: { rotulo: string; situacao?: Situacao }[] = [
  { rotulo: 'Todos' },
  { rotulo: 'Ativos', situacao: 'active' },
  { rotulo: 'Ocultos', situacao: 'hidden' },
]

const numero = new Intl.NumberFormat('pt-BR')

function focoContinuaEm(elemento: HTMLElement | null) {
  return document.activeElement === elemento || document.activeElement === document.body
}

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
  const maisRef = useRef<HTMLButtonElement>(null)
  const buscaId = useId()
  const [pedidosDeFoco, setPedidosDeFoco] = useState(0)

  const itens = lista.data?.pages.flatMap((pagina) => pagina.items ?? []) ?? []
  const total = lista.data?.pages.at(-1)?.totalItems ?? 0

  let rotuloDeMais = lista.isFetchNextPageError ? 'Tentar de novo' : 'Mostrar mais'
  if (lista.isFetchingNextPage) {
    rotuloDeMais = 'Carregando…'
  }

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
    setParametros(novos, { replace: true })
  }, [busca, parametros, setParametros])

  function carregarMais() {
    if (!lista.isFetchingNextPage) {
      void lista.fetchNextPage()
    }
  }

  useEffect(() => {
    if (lista.isFetchNextPageError && focoContinuaEm(maisRef.current)) {
      maisRef.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [lista.isFetchNextPageError, lista.errorUpdatedAt])

  function filtrar(nova: Situacao | undefined) {
    const novos = new URLSearchParams(parametros)
    if (nova) {
      novos.set('status', nova)
    } else {
      novos.delete('status')
    }
    setParametros(novos, { replace: true })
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 ref={tituloRef} tabIndex={-1} className="text-3xl font-bold tracking-tight">
          Restaurantes
        </h1>
        <Button asChild>
          <Link to="/equipe/restaurantes/novo" state={{ voltarPara: `?${parametros}` }}>
            <Plus aria-hidden="true" />
            Novo restaurante
          </Link>
        </Button>
      </div>

      <div className="relative">
        <label htmlFor={buscaId} className="sr-only">
          Buscar restaurante
        </label>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          id={buscaId}
          type="search"
          autoComplete="off"
          maxLength={120}
          placeholder="Buscar restaurante"
          className="pl-12"
          value={texto}
          onChange={(evento) => setTexto(normalizarTexto(evento.target.value))}
        />
      </div>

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

      <p aria-live="polite" className="text-sm text-muted-foreground empty:absolute">
        {itens.length > 0 && `${numero.format(total)} ${total === 1 ? 'restaurante' : 'restaurantes'}`}
      </p>

      {lista.isPending && (
        <div role="status" className="flex flex-col gap-3">
          <span className="sr-only">Carregando restaurantes…</span>
          <Skeleton className="h-40 lg:h-28" />
          <Skeleton className="h-40 lg:h-28" />
          <Skeleton className="h-40 lg:h-28" />
        </div>
      )}

      {lista.isError && !lista.isFetchNextPageError && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" />
          <div className="flex flex-col items-start gap-2">
            <p>{mensagemDoErro(lista.error)}</p>
            <Button variant="outline" size="sm" onClick={() => void lista.refetch()}>
              Tentar de novo
            </Button>
          </div>
        </Alert>
      )}

      {lista.isSuccess && itens.length === 0 && (
        <p role="status" className="py-8 text-center text-muted-foreground">
          {busca || situacao ? 'Nenhum restaurante encontrado.' : 'Nada por aqui ainda.'}
        </p>
      )}

      {itens.length > 0 && (
        <ul className="flex flex-col gap-3">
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
        </ul>
      )}

      {lista.isFetchNextPageError && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" />
          <p>{mensagemDoErro(lista.error)}</p>
        </Alert>
      )}

      {lista.hasNextPage && (!lista.isError || lista.isFetchNextPageError) && (
        <Button ref={maisRef} variant="outline" onClick={carregarMais} aria-disabled={lista.isFetchingNextPage || undefined}>
          {lista.isFetchingNextPage && <LoaderCircle aria-hidden="true" className="animate-spin" />}
          {rotuloDeMais}
        </Button>
      )}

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
              {ocultar.isPending && <LoaderCircle aria-hidden="true" className="animate-spin" />}
              {ocultar.isPending ? 'Ocultando…' : 'Ocultar'}
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
