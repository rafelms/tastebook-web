import { useId } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import { LinkDePessoa } from '@/components/ui/link-de-pessoa'
import { Stars } from '@/components/ui/stars'
import { formatDecimos } from '@/lib/format'
import { nomeDaPessoa, type Pessoa } from '@/lib/pessoa'
import { tempoRelativo } from '@/lib/tempo'

type CartaoDeVisitaProps = {
  autor?: Pessoa | null
  estrelas?: number | null
  comentario?: string | null
  pratos?: { id?: string; name?: string; score?: number | null }[] | null
  criadaEm?: string | null
}

export function CartaoDeVisita({ autor, estrelas, comentario, pratos, criadaEm }: CartaoDeVisitaProps) {
  const tituloId = useId()

  return (
    <Card asChild>
      <article aria-labelledby={tituloId} className="flex flex-col gap-3 p-4">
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
        {estrelas != null && <Stars nota={estrelas} />}
        {comentario && <p className="leading-6 wrap-anywhere whitespace-pre-line">{comentario}</p>}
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
