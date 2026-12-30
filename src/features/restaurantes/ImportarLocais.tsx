import { CircleAlert, CircleCheck, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Spinner } from '@/components/ui/spinner'
import type { Importacao } from './importacaoDeLocais'

type StatusDaImportacaoProps = {
  importacao: Importacao | undefined
  erroDoArquivo: string | undefined
  onFecharErroDoArquivo: () => void
  onParar: () => void
  onContinuar: () => void
  onFechar: () => void
}

const numero = new Intl.NumberFormat('pt-BR')

const anuncios: Partial<Record<Importacao['status'], string>> = {
  enviando: 'Importando locais.',
  esperando: 'Limite de envios atingido. A importação continua sozinha em alguns segundos.',
  parando: 'Parando a importação.',
  parado: 'Importação parada.',
  concluido: 'Importação concluída.',
}

export function StatusDaImportacao({ importacao, erroDoArquivo, onFecharErroDoArquivo, onParar, onContinuar, onFechar }: StatusDaImportacaoProps) {
  const tituloRef = useRef<HTMLHeadingElement>(null)
  const cartaoRef = useRef<HTMLElement>(null)
  const ultimoFocoNoCartao = useRef<HTMLElement | null>(null)
  const botaoPararRef = useRef<HTMLButtonElement>(null)
  const focoNoParar = useRef(false)
  const status = importacao?.status

  useEffect(() => {
    function aoReceberFoco(evento: FocusEvent) {
      const alvo = evento.target
      ultimoFocoNoCartao.current = alvo instanceof HTMLElement && cartaoRef.current?.contains(alvo) ? alvo : null
    }
    document.addEventListener('focusin', aoReceberFoco)
    return () => document.removeEventListener('focusin', aoReceberFoco)
  }, [])

  useEffect(() => {
    if (status === 'enviando' && focoNoParar.current) {
      focoNoParar.current = false
      botaoPararRef.current?.focus({ preventScroll: true })
    }
  }, [status])

  useEffect(() => {
    if (!status) {
      ultimoFocoNoCartao.current = null
      return
    }
    if (!['parado', 'falhou', 'concluido'].includes(status)) {
      return
    }
    const ativo = document.activeElement
    const focoNoCartao = cartaoRef.current?.contains(ativo) === true
    const botaoSumiu = ultimoFocoNoCartao.current !== null && !ultimoFocoNoCartao.current.isConnected && (ativo === null || ativo === document.body)
    ultimoFocoNoCartao.current = null
    if (focoNoCartao || botaoSumiu) {
      tituloRef.current?.focus({ preventScroll: true })
    }
  }, [status])

  const percentual = importacao && importacao.total > 0 ? Math.round((importacao.enviados / importacao.total) * 100) : 0

  const temConteudo = Boolean(erroDoArquivo) || importacao !== undefined

  function continuar() {
    focoNoParar.current = true
    onContinuar()
  }

  return (
    <>
      <p role="status" aria-live="polite" className="sr-only">
        {status ? anuncios[status] : ''}
      </p>
      {temConteudo && (
        <section className="flex flex-col gap-4" ref={cartaoRef}>
          {erroDoArquivo && (
            <Alert role="alert" variant="destructive" className="justify-between">
              <div className="flex items-start gap-3">
                <CircleAlert aria-hidden="true" />
                <p>{erroDoArquivo}</p>
              </div>
              <Button type="button" variant="livre" size="icon" aria-label="Fechar aviso" onClick={onFecharErroDoArquivo}>
                <X aria-hidden="true" />
              </Button>
            </Alert>
          )}

          {importacao && importacao.status === 'falhou' && (
            <Alert role="alert" variant="destructive">
              <CircleAlert aria-hidden="true" />
              <div className="flex flex-col items-start gap-3">
                <h2 ref={tituloRef} tabIndex={-1} className="text-lg font-bold outline-none">
                  A importação parou
                </h2>
                <p>{importacao.motivo}</p>
                <p>
                  {numero.format(importacao.enviados)} de {numero.format(importacao.total)} enviados até aqui. Os enviados já estão salvos.
                </p>
                <div className="flex flex-wrap gap-2">
                  {importacao.lotes.length > 0 && (
                    <Button type="button" variant="secondary" onClick={continuar}>
                      Continuar
                    </Button>
                  )}
                  <Button type="button" variant="secondary" onClick={onFechar}>
                    Fechar aviso
                  </Button>
                </div>
              </div>
            </Alert>
          )}

          {importacao && importacao.status !== 'falhou' && (
            <Card className="flex flex-col gap-3 p-5">
              {importacao.status === 'concluido' ? (
                <>
                  <div className="flex items-start gap-3">
                    <CircleCheck aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-oliva" />
                    <h2 ref={tituloRef} tabIndex={-1} className="text-xl font-bold outline-none">
                      Importação concluída
                    </h2>
                  </div>
                  <p>
                    {numero.format(importacao.recebidos)} recebidos · {numero.format(importacao.criados)} criados · {numero.format(importacao.ignorados)} já
                    existiam.
                  </p>
                  <div>
                    <Button type="button" variant="secondary" onClick={onFechar}>
                      Fechar aviso
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <h2 ref={tituloRef} tabIndex={-1} className="flex items-center gap-2 text-xl font-bold outline-none">
                    {importacao.status === 'parado' ? 'Importação parada' : importacao.status === 'parando' ? 'Parando a importação…' : 'Importando locais…'}
                    {(importacao.status === 'enviando' || importacao.status === 'esperando' || importacao.status === 'parando') && <Spinner />}
                  </h2>
                  <div role="progressbar" aria-label="Importação" aria-valuemin={0} aria-valuemax={100} aria-valuenow={percentual} className="h-2.5 overflow-hidden rounded-full bg-secondary">
                    <div className="h-full bg-primary transition-[width] duration-200" style={{ width: `${percentual}%` }} />
                  </div>
                  <p>
                    {numero.format(importacao.enviados)} de {numero.format(importacao.total)} enviados · release {importacao.release}
                  </p>
                  <p className="text-muted-foreground">
                    {numero.format(importacao.criados)} novos · {numero.format(importacao.ignorados)} já existiam
                  </p>
                  {(importacao.status === 'enviando' || importacao.status === 'esperando') && <p>Deixe esta tela aberta.</p>}
                  {importacao.status === 'esperando' && (
                    <p>Muitos envios em pouco tempo. Continuo sozinho em cerca de {importacao.esperaSegundos} segundos. Você pode parar agora.</p>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {importacao.status === 'parado' && importacao.proximo < importacao.lotes.length && (
                      <Button type="button" variant="secondary" onClick={continuar}>
                        Continuar
                      </Button>
                    )}
                    {(importacao.status === 'enviando' || importacao.status === 'esperando') && (
                      <Button ref={botaoPararRef} type="button" variant="secondary" onClick={onParar}>
                        Parar
                      </Button>
                    )}
                  </div>
                </>
              )}
            </Card>
          )}
        </section>
      )}
    </>
  )
}
