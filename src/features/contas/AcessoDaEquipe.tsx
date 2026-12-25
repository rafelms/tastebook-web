import { ChevronRight, Store } from 'lucide-react'
import { Link } from 'react-router'
import { Card } from '@/components/ui/card'

export function AcessoDaEquipe() {
  return (
    <Card asChild>
      <Link to="/equipe/restaurantes" className="flex min-h-14 items-center gap-3 px-(--margem) py-4 font-semibold transition-colors duration-200 hover:bg-secondary">
        <Store aria-hidden="true" className="size-5" />
        <span className="flex-1">Restaurantes</span>
        <ChevronRight aria-hidden="true" className="size-5 text-muted-foreground" />
      </Link>
    </Card>
  )
}
