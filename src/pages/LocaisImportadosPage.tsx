import { Search, Upload } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ChangeEvent } from 'react'
import { useBlocker, useSearchParams } from 'react-router'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle } from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { StatusDaImportacao } from '@/features/restaurantes/ImportarLocais'
import { lerArquivoDeImportacao } from '@/features/restaurantes/candidatos'
import { ListaDeCandidatos } from '@/features/restaurantes/ListaDeCandidatos'
import { useImportacaoDeLocais } from '@/features/restaurantes/importacaoDeLocais'
import { useInvalidarCandidatos } from '@/features/restaurantes/hooksCandidatos'
import { normalizarTexto } from '@/lib/texto'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { cn } from '@/lib/utils'
import { useEquipe } from './useEquipe'

const coluna = 'mx-auto flex w-full max-w-[45rem] flex-col'

export function LocaisImportadosPage() {
  const { avisar, onSemPermissao } = useEquipe()
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const entradaRef = useRef<HTMLInputElement>(null)
  const buscaId = useId()
  const [parametros, setParametros] = useSearchParams()
  const [texto, setTexto] = useState(parametros.get('q') ?? '')
  const busca = useDebouncedValue(texto.trim(), 300)
  const [erroDoArquivo, setErroDoArquivo] = useState<string>()
  const invalidar = useInvalidarCandidatos()
  const { importacao, iniciar, parar, continuar, fechar, ocupada } = useImportacaoDeLocais(() => void invalidar(), onSemPermissao)
  const bloqueio = useBlocker(({ currentLocation, nextLocation }) => ocupada && currentLocation.pathname !== nextLocation.pathname)
  const origemDoBloqueio = useRef<HTMLElement | null>(null)
  const botaoImportarRef = useRef<HTMLButtonElement>(null)

  function focarImportar() {
    const botao = botaoImportarRef.current
    ;(botao && !botao.disabled ? botao : tituloRef.current)?.focus()
  }

  useEffect(() => {
    if (bloqueio.state === 'blocked') {
      origemDoBloqueio.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
  }, [bloqueio.state])

  useEffect(() => {
    if (!ocupada && bloqueio.state === 'blocked') {
      bloqueio.reset()
    }
  }, [ocupada, bloqueio])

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

  useEffect(() => {
    if (!ocupada) {
      return
    }
    function avisarAoFechar(evento: BeforeUnloadEvent) {
      evento.preventDefault()
    }
    window.addEventListener('beforeunload', avisarAoFechar)
    return () => window.removeEventListener('beforeunload', avisarAoFechar)
  }, [ocupada])

  async function escolherArquivo(evento: ChangeEvent<HTMLInputElement>) {
    const arquivo = evento.target.files?.[0]
    evento.target.value = ''
    if (!arquivo) {
      return
    }
    setErroDoArquivo(undefined)
    const leitura = lerArquivoDeImportacao(await arquivo.text())
    if (!leitura.ok) {
      setErroDoArquivo(leitura.motivo)
      return
    }
    fechar()
    iniciar(leitura.arquivo)
  }

  return (
    <div className="flex flex-col">
      <TopoColorido>
        <div className={cn(coluna, 'items-start gap-5 lg:pt-4')}>
          <h1 ref={tituloRef} tabIndex={-1} className="text-[length:min(2.625rem,9vw)] leading-[1.02] font-extrabold tracking-[-0.035em] wrap-anywhere outline-none lg:text-[length:min(3.5rem,calc((100vw-21rem)/7))]">
            Locais importados
          </h1>
          <input ref={entradaRef} type="file" accept="application/json,.json" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={escolherArquivo} />
          <Button ref={botaoImportarRef} type="button" variant="solido" className="min-h-13" disabled={ocupada} onClick={() => entradaRef.current?.click()}>
            <Upload aria-hidden="true" />
            Importar arquivo
          </Button>
          <div className="relative w-full">
            <label htmlFor={buscaId} className="sr-only">
              Buscar local
            </label>
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-dica" />
            <Input
              id={buscaId}
              type="search"
              autoComplete="off"
              maxLength={120}
              placeholder="Nome, endereço ou bairro"
              className="h-13.5 rounded-full pr-5 pl-12"
              value={texto}
              onChange={(evento) => setTexto(normalizarTexto(evento.target.value))}
            />
          </div>
        </div>
      </TopoColorido>

      <div className={cn(coluna, 'gap-8 pt-6')}>
        <StatusDaImportacao
          importacao={importacao}
          erroDoArquivo={erroDoArquivo}
          onFecharErroDoArquivo={() => {
            setErroDoArquivo(undefined)
            focarImportar()
          }}
          onParar={parar}
          onContinuar={() => {
            setErroDoArquivo(undefined)
            continuar()
          }}
          onFechar={() => {
            fechar()
            focarImportar()
          }}
        />
        <ListaDeCandidatos busca={busca} onAviso={avisar} onSemPermissao={onSemPermissao} tituloRef={tituloRef} />
      </div>

      <AlertDialog open={bloqueio.state === 'blocked'} onOpenChange={(aberto) => !aberto && bloqueio.state === 'blocked' && bloqueio.reset()}>
        <AlertDialogContent
          onCloseAutoFocus={(evento) => {
            evento.preventDefault()
            const origem = origemDoBloqueio.current
            ;(origem?.isConnected ? origem : tituloRef.current)?.focus()
          }}
        >
          <AlertDialogTitle>Sair agora?</AlertDialogTitle>
          <AlertDialogDescription>A importação para no lote atual. Os locais já enviados continuam salvos.</AlertDialogDescription>
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <AlertDialogCancel asChild>
              <Button variant="secondary" onClick={() => bloqueio.state === 'blocked' && bloqueio.reset()}>
                Continuar importando
              </Button>
            </AlertDialogCancel>
            <Button
              onClick={() => {
                parar()
                if (bloqueio.state === 'blocked') {
                  bloqueio.proceed()
                }
              }}
            >
              Sair
            </Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
