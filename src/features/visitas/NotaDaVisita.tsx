import { Star } from 'lucide-react'
import { useId } from 'react'
import { FieldError } from '@/components/ui/field'
import { cn } from '@/lib/utils'

export function NotaDaVisita({ valor, erro, onChange }: { valor: number; erro?: string; onChange: (valor: number) => void }) {
  const grupo = useId()

  return (
    <fieldset data-slot="field" aria-describedby={erro ? `${grupo}-erro` : undefined} className="min-w-0">
      <legend className="text-[1.375rem] leading-tight font-bold tracking-tight">Que nota você dá para a visita?</legend>
      <div className="-ml-0.5 flex flex-wrap items-center gap-1 pt-2.5 pb-0.5">
        {[1, 2, 3, 4, 5].map((estrelas) => (
          <label
            key={estrelas}
            className="relative flex size-12 cursor-pointer items-center justify-center rounded-full has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name={grupo}
              value={estrelas}
              checked={valor === estrelas}
              aria-invalid={erro && valor === estrelas ? true : undefined}
              aria-describedby={erro && valor === estrelas ? `${grupo}-erro` : undefined}
              aria-label={estrelas === 1 ? '1 estrela' : `${estrelas} estrelas`}
              onChange={() => onChange(estrelas)}
              className="absolute inset-0 cursor-pointer appearance-none rounded-full outline-none"
            />
            <Star
              aria-hidden="true"
              className={cn('pointer-events-none size-9.5', estrelas <= valor ? 'fill-mustard text-mustard' : 'text-input')}
            />
          </label>
        ))}
        <span aria-live="polite" className="ml-1.5 font-semibold whitespace-nowrap">
          {valor} de 5
        </span>
      </div>
      <FieldError id={`${grupo}-erro`}>{erro}</FieldError>
    </fieldset>
  )
}
