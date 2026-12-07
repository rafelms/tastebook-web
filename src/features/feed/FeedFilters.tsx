import { Chip } from '@/components/ui/chip'
import type { FiltroFeed } from './types'

const filtros: { valor: FiltroFeed; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'amigos', rotulo: 'Amigos' },
  { valor: 'perto', rotulo: 'Perto de mim' },
  { valor: 'melhores', rotulo: 'Mais bem avaliados' },
]

type FeedFiltersProps = {
  ativo: FiltroFeed
  onChange: (filtro: FiltroFeed) => void
}

export function FeedFilters({ ativo, onChange }: FeedFiltersProps) {
  return (
    <div role="group" aria-label="Filtrar o feed" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0">
      {filtros.map(({ valor, rotulo }) => (
        <Chip key={valor} selected={ativo === valor} onClick={() => onChange(valor)}>
          {rotulo}
        </Chip>
      ))}
    </div>
  )
}
