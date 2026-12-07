import { Link } from 'react-router'
import { Card } from '@/components/ui/card'
import { formatNota } from '@/lib/format'
import { cn } from '@/lib/utils'

export type TopSemanaItem = {
  posicao: number
  nome: string
  tipo: string
  nota: number
}

type TopSemanaCardProps = {
  itens: TopSemanaItem[]
}

export function TopSemanaCard({ itens }: TopSemanaCardProps) {
  return (
    <Card asChild>
      <section aria-labelledby="top-semana" className="p-5">
        <h2 id="top-semana" className="text-lg font-bold">
          Top 5 da semana
        </h2>
        <ol className="mt-4 flex flex-col gap-3">
          {itens.map((item) => (
            <li key={item.posicao} className="flex items-center gap-3">
              <span
                className={cn(
                  'flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                  item.posicao <= 3 ? 'bg-mustard text-ink' : 'bg-secondary',
                )}
              >
                {item.posicao}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{item.nome}</span>
                <span className="block text-sm text-muted-foreground">{item.tipo}</span>
              </span>
              <span className="font-bold text-sage-text">{formatNota(item.nota)}</span>
            </li>
          ))}
        </ol>
        <Link to="/ranking" className="mt-4 inline-flex h-11 items-center font-semibold text-brand-text underline-offset-4 hover:underline">
          Ver ranking completo
        </Link>
      </section>
    </Card>
  )
}
