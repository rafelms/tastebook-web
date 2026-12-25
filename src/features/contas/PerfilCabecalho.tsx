import { MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { nomeDaCidade } from '@/lib/cidades'
import type { Perfil } from './api'

const numero = new Intl.NumberFormat('pt-BR')

type PerfilCabecalhoProps = {
  perfil: Perfil
  children?: ReactNode
}

function Contagem({ valor, singular, plural }: { valor: number; singular: string; plural: string }) {
  return (
    <div className="flex flex-row-reverse flex-wrap-reverse items-baseline justify-end gap-x-1.5">
      <dt className="text-base">{valor === 1 ? singular : plural}</dt>
      <dd className="text-[1.625rem] leading-8 font-extrabold tracking-tight">{numero.format(valor)}</dd>
    </div>
  )
}

export function PerfilCabecalho({ perfil, children }: PerfilCabecalhoProps) {
  const nome = perfil.displayName ?? perfil.username ?? ''

  return (
    <section aria-labelledby="perfil-nome" className="@container flex flex-col gap-5">
      <div className="flex items-center gap-4">
        <Avatar
          nome={nome}
          cor={perfil.avatarColor}
          className="size-[min(5.5rem,28vw,32cqw)] text-[length:min(1.875rem,9.5vw,11cqw)] font-extrabold ring-2 ring-topo-texto dark:ring-2 dark:ring-topo-texto"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <h1 id="perfil-nome" className="text-[length:min(2.125rem,11vw)] leading-[1.05] font-extrabold tracking-[-0.03em] break-words lg:text-[length:min(2.75rem,14cqw)]">
            {nome}
          </h1>
          <p className="break-all">@{perfil.username}</p>
        </div>
      </div>
      {perfil.city && (
        <p className="flex items-center gap-2">
          <MapPin aria-hidden="true" className="size-5 shrink-0" />
          <span className="sr-only">Cidade:</span>
          <span>{nomeDaCidade(perfil.city)}</span>
        </p>
      )}
      <dl className="flex flex-wrap gap-x-7 gap-y-2">
        <Contagem valor={perfil.followersCount ?? 0} singular="seguidor" plural="seguidores" />
        <Contagem valor={perfil.followingCount ?? 0} singular="seguindo" plural="seguindo" />
      </dl>
      {children}
    </section>
  )
}
