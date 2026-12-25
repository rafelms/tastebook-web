import { Utensils } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/ui/avatar'
import { LinkDePessoa } from '@/components/ui/link-de-pessoa'
import { Pontilhado } from '@/components/ui/pontilhado'
import { Stars } from '@/components/ui/stars'
import { TextoLongo } from '@/components/ui/texto-longo'
import { formatDecimos } from '@/lib/format'
import { nomeDaPessoa, type Pessoa } from '@/lib/pessoa'
import { tempoRelativo } from '@/lib/tempo'

type CartaoDeVisitaProps = {
  id?: string
  autor?: Pessoa | null
  restaurante?: { id?: string; name?: string; neighborhood?: string | null } | null
  estrelas?: number | null
  comentario?: string | null
  pratos?: { id?: string; name?: string; score?: number | null }[] | null
  criadaEm?: string | null
}

export function CartaoDeVisita({ id, autor, restaurante, estrelas, comentario, pratos, criadaEm }: CartaoDeVisitaProps) {
  const tituloId = useId()
  const restauranteId = useId()

  return (
    <article
      aria-labelledby={restaurante ? `${tituloId} ${restauranteId}` : tituloId}
      className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-3 px-(--margem) py-5"
    >
      <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-3">
        <Avatar nome={nomeDaPessoa(autor)} cor={autor?.avatarColor ?? undefined} className="size-[min(2.75rem,14vw)] text-[length:min(0.875rem,4.375vw)]" />
        <div className="min-w-0">
          <h3 id={tituloId} className="leading-6 font-semibold">
            <LinkDePessoa pessoa={autor} />
          </h3>
          {criadaEm && (
            <p className="text-sm text-muted-foreground">
              <time dateTime={criadaEm}>{tempoRelativo(criadaEm)}</time>
            </p>
          )}
        </div>
      </div>
      {restaurante && (
        <p id={restauranteId} className="col-span-2">
          <Link to={`/r/${restaurante.id}`} className="group flex min-h-11 items-center gap-2 rounded-sm">
            <Utensils aria-hidden="true" className="size-5 shrink-0 text-brand-text" />
            <span className="min-w-0 wrap-anywhere">
              <span className="font-semibold group-hover:underline">{restaurante.name}</span>
              {restaurante.neighborhood && (
                <>
                  {' · '}
                  <span className="text-muted-foreground">{restaurante.neighborhood}</span>
                </>
              )}
            </span>
          </Link>
        </p>
      )}
      {estrelas != null && <Stars
          nota={estrelas}
          className="col-span-2 min-[22.5rem]:col-span-1 min-[22.5rem]:col-start-2 min-[22.5rem]:row-start-1 min-[22.5rem]:self-center"
        />}
      {comentario && (
        <TextoLongo id={id ?? tituloId} texto={comentario} de={nomeDaPessoa(autor)} className="col-span-2" />
      )}
      {pratos && pratos.length > 0 && (
        <ul aria-label="Pratos avaliados" className="col-span-2 flex flex-col gap-2">
          {pratos.map((prato) => (
            <li key={prato.id} className="flex items-baseline-last gap-x-[min(0.5rem,2.5vw)] leading-6">
              <span className="min-w-0 wrap-anywhere">{prato.name}</span>
              {prato.score != null && (
                <>
                  <Pontilhado />
                  <strong className="shrink-0 font-bold text-sage-text tabular-nums">{formatDecimos(prato.score)}</strong>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
