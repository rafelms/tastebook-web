import { CircleAlert } from 'lucide-react'
import { useRef, useState, type FormEvent } from 'react'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CampoTexto } from '@/components/ui/campo-texto'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { mensagemDoErro } from '@/lib/apiError'
import { normalizarTexto } from '@/lib/texto'
import { useSelectComOpcoes } from '@/lib/useSelectComOpcoes'
import type { CorrecaoEmLote, ResultadoDoLote } from './api'
import { useCozinhas } from './hooks'
import { ErroDoBloco } from '@/components/ui/erro-do-bloco'
import { useErroDoBloco } from '@/lib/useErroDoBloco'
import { useCorrigirCandidatos } from './hooksCandidatos'

type CorrigirVariosProps = {
  ids: string[]
  onFechar: () => void
  onConcluir: (resultado: ResultadoDoLote) => void
  onDevolverFoco: () => void
  onSemPermissao: () => void
}

export function CorrigirVarios({ ids, onFechar, onConcluir, onDevolverFoco, onSemPermissao }: CorrigirVariosProps) {
  const [bairro, setBairro] = useState('')
  const [tipo, setTipo] = useState('')
  const [faltando, setFaltando] = useState(false)
  const concluiu = useRef(false)
  const formRef = useRef<HTMLFormElement>(null)
  const bairroRef = useRef<HTMLInputElement>(null)
  const tipoRef = useRef<HTMLButtonElement>(null)
  const cozinhas = useCozinhas()
  const erroDasCozinhas = useErroDoBloco(cozinhas)
  const abertura = useSelectComOpcoes((cozinhas.data?.length ?? 0) > 0)
  const correcao = useCorrigirCandidatos(onSemPermissao)
  const quantidade = ids.length
  const singular = quantidade === 1
  const tipoNaLista = (cozinhas.data ?? []).some((cozinha) => String(cozinha.id) === tipo)
  const textoDoTipoSemLista = tipo === '' || tipoNaLista ? undefined : cozinhas.isPending ? 'Carregando…' : 'Tipo de comida'

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (correcao.isPending) {
      return
    }
    const dados: CorrecaoEmLote = { ids }
    if (bairro.trim() !== '') {
      dados.neighborhood = bairro.trim()
    }
    if (tipo !== '') {
      dados.cuisineId = Number(tipo)
    }
    if (dados.neighborhood === undefined && dados.cuisineId === undefined) {
      setFaltando(true)
      bairroRef.current?.focus()
      return
    }
    setFaltando(false)
    correcao.mutate(
      { tipo: 'lote', dados },
      {
        onSuccess: (resultado) => {
          if (resultado.tipo === 'lote') {
            concluiu.current = true
            onConcluir(resultado.resultado)
          }
        },
      },
    )
  }

  return (
    <AlertDialog open onOpenChange={(aberto) => !aberto && !correcao.isPending && onFechar()}>
      <AlertDialogContent
        className="max-w-[min(28rem,100%)] max-sm:top-auto max-sm:bottom-0 max-sm:left-0 max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:translate-y-0 max-sm:rounded-t-3xl max-sm:rounded-b-none max-sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onOpenAutoFocus={(evento) => {
          evento.preventDefault()
          bairroRef.current?.focus({ preventScroll: true })
        }}
        onCloseAutoFocus={(evento) => {
          evento.preventDefault()
          if (!concluiu.current) {
            onDevolverFoco()
          }
        }}
      >
        <AlertDialogTitle>Corrigir vários</AlertDialogTitle>
        <AlertDialogDescription>
          {singular ? 'O que você preencher vale para este local.' : `O que você preencher vale para os ${quantidade}.`} O que ficar vazio não muda.
        </AlertDialogDescription>

        <form ref={formRef} noValidate onSubmit={enviar} className="flex flex-col gap-4">
          {faltando && (
            <Alert role="alert" variant="destructive">
              <CircleAlert aria-hidden="true" />
              <p>Preencha o bairro ou o tipo de comida para salvar.</p>
            </Alert>
          )}
          {correcao.isError && (
            <Alert role="alert" variant="destructive">
              <CircleAlert aria-hidden="true" />
              <p>{mensagemDoErro(correcao.error)}</p>
            </Alert>
          )}

          <CampoTexto
            ref={bairroRef}
            rotulo="Bairro"
            name="neighborhood"
            autoComplete="off"
            autoCapitalize="words"
            maxLength={80}
            value={bairro}
            onChange={(evento) => setBairro(normalizarTexto(evento.target.value))}
          />

          <div className="flex flex-col gap-2">
            <span className="text-base font-semibold">Tipo de comida</span>
            {Boolean(erroDasCozinhas) && (
              <ErroDoBloco destinoRef={tipoRef} erro={erroDasCozinhas} carregando={cozinhas.isFetching} onTentarDeNovo={() => void cozinhas.refetch()} />
            )}
            <Select value={tipo} {...abertura} onValueChange={(valor) => setTipo(valor === 'nao-mudar' ? '' : valor)}>
              <SelectTrigger ref={tipoRef} aria-label="Tipo de comida">
                <SelectValue placeholder="Não mudar">{textoDoTipoSemLista}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="nao-mudar">Não mudar</SelectItem>
                {(cozinhas.data ?? []).map((cozinha) => (
                  <SelectItem key={cozinha.id} value={String(cozinha.id)}>
                    {cozinha.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <AlertDialogCancel asChild>
              <Button type="button" variant="outline" disabled={correcao.isPending}>
                Cancelar
              </Button>
            </AlertDialogCancel>
            <Button type="submit" aria-disabled={correcao.isPending || undefined}>
              {correcao.isPending && <Spinner />}
              {correcao.isPending ? 'Salvando…' : singular ? 'Salvar' : `Salvar nos ${quantidade}`}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
