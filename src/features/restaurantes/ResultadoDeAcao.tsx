import { CircleAlert, CircleCheck, Pencil, Trash, X } from 'lucide-react'
import type { RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { textoDoMotivo, type FalhaDoLote } from './candidatos'
import type { AcaoEmLote } from './hooksCandidatos'

export type AcaoDoResultado = AcaoEmLote | 'corrigir'

export type ResultadoDeAcao = {
  acao: AcaoDoResultado
  feitos: number
  falhas: FalhaDoLote[]
  nomes: Record<string, string>
  erro?: string
}

const palavras: Record<AcaoDoResultado, [string, string]> = {
  aprovar: ['aprovado', 'aprovados'],
  descartar: ['descartado', 'descartados'],
  restaurar: ['restaurado', 'restaurados'],
  corrigir: ['corrigido', 'corrigidos'],
}

function tituloDoResultado({ acao, feitos, falhas }: ResultadoDeAcao) {
  const [singular, plural] = palavras[acao]
  const parte = `${feitos} ${feitos === 1 ? singular : plural}`
  return falhas.length === 0 ? `${parte}.` : `${parte}, ${falhas.length} não.`
}

type ResultadoDeAcaoProps = {
  resultado: ResultadoDeAcao
  tituloRef: RefObject<HTMLHeadingElement | null>
  onCorrigir: (id: string, origem: HTMLElement) => void
  onDescartar: (id: string, origem: HTMLElement) => void
  onFechar: () => void
}

export function ResultadoDeAcaoCartao({ resultado, tituloRef, onCorrigir, onDescartar, onFechar }: ResultadoDeAcaoProps) {
  return (
    <Card role="status" className="flex flex-col gap-3 p-5">
      <div className="flex items-start gap-3">
        {resultado.feitos > 0 && <CircleCheck aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-oliva" />}
        <h2 ref={tituloRef} tabIndex={-1} className="flex-1 text-xl leading-snug font-bold outline-none">
          {tituloDoResultado(resultado)}
        </h2>
        <Button type="button" variant="livre" size="icon" aria-label="Fechar aviso" onClick={onFechar}>
          <X aria-hidden="true" />
        </Button>
      </div>
      {resultado.erro && (
        <p role="alert" className="flex items-start gap-2 font-medium text-destructive">
          <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          <span>{resultado.erro}</span>
        </p>
      )}
      {resultado.falhas.length > 0 && (
        <ul className="flex flex-col">
          {resultado.falhas.map((falha, indice) => (
            <li key={`${falha.id}-${indice}`} className={`flex flex-col items-start gap-1 py-3 ${indice > 0 ? 'border-t border-border' : ''}`}>
              <strong className="font-semibold wrap-anywhere">{resultado.nomes[falha.id ?? ''] ?? 'Local'}</strong>
              <p className="text-muted-foreground">{textoDoMotivo(falha)}</p>
              {falha.reason === 'missing_data' && falha.id && (
                <Button type="button" variant="livre" className="-ml-3 min-h-11 px-3" onClick={(evento) => onCorrigir(falha.id ?? '', evento.currentTarget)}>
                  <Pencil aria-hidden="true" className="size-4" />
                  Corrigir
                </Button>
              )}
              {falha.reason === 'duplicate' && falha.id && resultado.acao === 'aprovar' && (
                <Button type="button" variant="livre" className="-ml-3 min-h-11 px-3 whitespace-nowrap" onClick={(evento) => onDescartar(falha.id ?? '', evento.currentTarget)}>
                  <Trash aria-hidden="true" className="size-4" />
                  Descartar
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
