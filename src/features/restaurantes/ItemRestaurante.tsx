import { Eye, EyeOff, Pencil } from 'lucide-react'
import { useId, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '@/components/ui/button'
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
    <li className="first:rounded-t-2xl last:rounded-b-2xl focus-visible:-outline-offset-3">
      <article aria-labelledby={tituloId} className="flex flex-col px-(--margem) pt-4.5 pb-2.5">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h2 id={tituloId} className="min-w-0 text-lg font-semibold wrap-anywhere">
            {restaurante.name}
          </h2>
          {oculto && (
            <p className="flex items-center gap-1.5 rounded-full bg-secondary px-2.5 py-0.5 text-sm font-semibold">
              <EyeOff aria-hidden="true" className="size-4" />
              Oculto
            </p>
          )}
        </div>
        <p className="mt-0.5 text-[0.9375rem] wrap-anywhere text-muted-foreground">{detalhes.filter(Boolean).join(' · ')}</p>
        <p className="text-[0.9375rem] wrap-anywhere text-muted-foreground">{restaurante.address}</p>
        <div className="mt-1.5 -ml-3 flex flex-wrap gap-2">
          <Button asChild variant="ghost" size="sm" className="px-3 text-[0.9375rem]">
            <Link to={`/equipe/restaurantes/${restaurante.id}`} state={{ voltarPara }} aria-label={`Editar ${restaurante.name}`}>
              <Pencil aria-hidden="true" />
              Editar
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="px-3 text-[0.9375rem]"
            onClick={alternar}
            disabled={bloqueado}
            aria-label={`${oculto ? 'Reativar' : 'Ocultar'} ${restaurante.name}`}
          >
            {reativando && <Spinner antes={oculto ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />} />}
            {!reativando && (oculto ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />)}
            {oculto ? 'Reativar' : 'Ocultar'}
          </Button>
        </div>
      </article>
    </li>
  )
}
