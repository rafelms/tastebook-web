import { Check, Pencil, TriangleAlert } from 'lucide-react'
import type { RefObject } from 'react'
import { Button } from '@/components/ui/button'
import { formatarCep } from '@/lib/cep'
import { nomeDaCidade } from '@/lib/cidades'
import { camposQueFaltam, textoDoAviso, textoDoQueFalta } from './candidatos'
import type { Candidato } from './api'

type ItemDeCandidatoProps = {
  candidato: Candidato
  selecionavel: boolean
  selecionado: boolean
  bloqueadoPeloLimite: boolean
  onAlternar: (candidato: Candidato, origem: HTMLElement) => void
  onCorrigir: (candidato: Candidato, origem: HTMLElement) => void
  botaoRef?: RefObject<HTMLButtonElement | null>
}

const etiqueta = 'inline-flex w-fit max-w-full items-start gap-2 rounded-xl bg-accent px-3 py-1.5 text-[0.9375rem] leading-snug font-medium text-accent-foreground'

export function ItemDeCandidato({ candidato, selecionavel, selecionado, bloqueadoPeloLimite, onAlternar, onCorrigir, botaoRef }: ItemDeCandidatoProps) {
  const nome = candidato.name ?? 'Local sem nome'
  const pendente = candidato.status === 'pending'
  const faltas = textoDoQueFalta(camposQueFaltam(candidato))
  const detalhes = [candidato.cuisine?.name, candidato.neighborhood, candidato.city ? nomeDaCidade(candidato.city) : undefined].filter(Boolean)
  const endereco = [candidato.address, candidato.postalCode ? `CEP ${formatarCep(candidato.postalCode)}` : undefined].filter(Boolean).join(', ')

  return (
    <li data-candidato={candidato.id} className="flex gap-2 px-2 py-3">
      {selecionavel && (
        <button
          type="button"
          role="checkbox"
          aria-checked={selecionado}
          aria-disabled={bloqueadoPeloLimite && !selecionado ? true : undefined}
          aria-label={`Selecionar ${nome}`}
          className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full"
          onClick={(evento) => onAlternar(candidato, evento.currentTarget)}
        >
          <span
            aria-hidden="true"
            className={`flex size-6 items-center justify-center rounded-[0.4375rem] border-2 ${selecionado ? 'border-primary bg-primary text-primary-foreground' : 'border-input'}`}
          >
            {selecionado && <Check className="size-4" />}
          </span>
        </button>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 py-1">
        <h3 className="text-lg leading-snug font-semibold wrap-anywhere">{nome}</h3>
        {detalhes.length > 0 && <p className="text-[0.9375rem] text-muted-foreground wrap-anywhere">{detalhes.join(' · ')}</p>}
        {endereco && <p className="text-[0.9375rem] text-muted-foreground wrap-anywhere">{endereco}</p>}
        {pendente && faltas && (
          <p className={etiqueta}>
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{faltas}.</span>
          </p>
        )}
        {(candidato.warnings ?? []).map((aviso) => (
          <p key={aviso} className={etiqueta}>
            <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>{textoDoAviso(aviso)}</span>
          </p>
        ))}
        {pendente && (
          <div className="-ml-3">
            <Button ref={botaoRef} type="button" variant="livre" className="min-h-11 px-3 text-[0.9375rem] font-semibold" onClick={(evento) => onCorrigir(candidato, evento.currentTarget)}>
              <Pencil aria-hidden="true" className="size-4" />
              Corrigir
              <span className="sr-only"> {nome}</span>
            </Button>
          </div>
        )}
      </div>
    </li>
  )
}
