import { Star } from 'lucide-react'
import { cn } from '@/lib/utils'

type StarsProps = {
  nota: number
  semNumero?: boolean
  naCorDoTexto?: boolean
  className?: string
}

export function Stars({ nota, semNumero = false, naCorDoTexto = false, className }: StarsProps) {
  return (
    <span className={cn('inline-flex items-center gap-1', className)}>
      <span className="sr-only">{`Nota ${nota} de 5`}</span>
      <span aria-hidden="true" className="inline-flex gap-0.5">
        {[1, 2, 3, 4, 5].map((posicao) => (
          <Star
            key={posicao}
            className={cn(
              'size-4',
              posicao <= nota && (naCorDoTexto ? 'fill-current' : 'fill-mustard text-mustard'),
              posicao > nota && (naCorDoTexto ? 'opacity-70' : 'text-muted-foreground/40'),
            )}
          />
        ))}
      </span>
      {!semNumero && (
        <span aria-hidden="true" className="text-sm font-semibold">
          {nota}
        </span>
      )}
    </span>
  )
}
