import { Utensils } from 'lucide-react'
import { useId } from 'react'
import { Link } from 'react-router'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { LinkDePessoa } from '@/components/ui/link-de-pessoa'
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
    <Card asChild>
      <article aria-labelledby={restaurante ? `${tituloId} ${restauranteId}` : tituloId} className="flex flex-col gap-3 p-4">
        <div className="flex items-center gap-3">
          <Avatar nome={nomeDaPessoa(autor)} cor={autor?.avatarColor ?? undefined} />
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
          <p id={restauranteId}>
            <Link to={`/r/${restaurante.id}`} className="group flex min-h-11 items-center gap-2 rounded-sm">
              <Utensils aria-hidden="true" className="size-5 shrink-0 text-brand" />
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
        {estrelas != null && <Stars nota={estrelas} />}
        {comentario && <TextoLongo id={id ?? tituloId} texto={comentario} de={nomeDaPessoa(autor)} />}
        {pratos && pratos.length > 0 && (
          <ul aria-label="Pratos avaliados" className="flex flex-wrap gap-2">
            {pratos.map((prato) => (
              <li key={prato.id} className="max-w-full rounded-full bg-secondary px-3 py-1.5 text-sm wrap-anywhere">
                {prato.name}
                {prato.score != null && <strong className="ml-1">{formatDecimos(prato.score)}</strong>}
              </li>
            ))}
          </ul>
        )}
      </article>
    </Card>
  )
}
