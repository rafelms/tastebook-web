import { Eye, EyeOff, Pencil } from 'lucide-react'
import { useId, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { nomeDaCidade } from '@/lib/cidades'
import type { Restaurante } from './api'
import { Spinner } from '@/components/ui/spinner'

type ItemRestauranteProps = {
  restaurante: Restaurante
  voltarPara: string
  reativando: boolean
  bloqueado: boolean
  onOcultar: (restaurante: Restaurante, origem: HTMLElement) => void
  onReativar: (restaurante: Restaurante, origem: HTMLElement) => void
}

export function ItemRestaurante({ restaurante, voltarPara, reativando, bloqueado, onOcultar, onReativar }: ItemRestauranteProps) {
  const tituloId = useId()
  const oculto = restaurante.status === 'hidden'
  const detalhes = [restaurante.cuisine?.name, restaurante.neighborhood, restaurante.city && nomeDaCidade(restaurante.city)]

  function alternar(evento: MouseEvent<HTMLButtonElement>) {
    const acao = oculto ? onReativar : onOcultar
    acao(restaurante, evento.currentTarget)
  }

  return (
    <li className="rounded-2xl">
      <Card asChild>
        <article aria-labelledby={tituloId} className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center lg:py-4">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <h2 id={tituloId} className="text-lg font-bold break-words">
              {restaurante.name}
            </h2>
            {oculto && (
              <p className="flex w-fit items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-sm font-semibold">
                <EyeOff aria-hidden="true" className="size-4" />
                Oculto
              </p>
            )}
            <p className="text-sm break-words text-muted-foreground">{detalhes.filter(Boolean).join(' · ')}</p>
            <p className="text-sm break-words text-muted-foreground">{restaurante.address}</p>
          </div>
          <div className="flex flex-wrap gap-2 lg:flex-col">
            <Button asChild variant="outline" size="sm">
              <Link to={`/equipe/restaurantes/${restaurante.id}`} state={{ voltarPara }} aria-label={`Editar ${restaurante.name}`}>
                <Pencil aria-hidden="true" />
                Editar
              </Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={alternar} disabled={bloqueado} aria-label={`${oculto ? 'Reativar' : 'Ocultar'} ${restaurante.name}`}>
              {reativando && <Spinner antes={oculto ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />} />}
              {!reativando && (oculto ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />)}
              {oculto ? 'Reativar' : 'Ocultar'}
            </Button>
          </div>
        </article>
      </Card>
    </li>
  )
}
