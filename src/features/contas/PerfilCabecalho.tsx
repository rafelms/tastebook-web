import { MapPin } from 'lucide-react'
import type { ReactNode } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { Card } from '@/components/ui/card'
import type { Perfil } from './api'
import { nomeDaCidade } from './useCampoCidade'

const numero = new Intl.NumberFormat('pt-BR')

type PerfilCabecalhoProps = {
  perfil: Perfil
  children?: ReactNode
}

function Contagem({ valor, singular, plural }: { valor: number; singular: string; plural: string }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-sm text-muted-foreground">{valor === 1 ? singular : plural}</dt>
      <dd className="text-2xl font-bold">{numero.format(valor)}</dd>
    </div>
  )
}

export function PerfilCabecalho({ perfil, children }: PerfilCabecalhoProps) {
  const nome = perfil.displayName ?? perfil.username ?? ''
  return (
    <Card asChild>
      <section aria-labelledby="perfil-nome" className="flex flex-col gap-6 p-6">
        <div className="flex items-center gap-4">
          <Avatar nome={nome} cor={perfil.avatarColor} className="size-20 text-2xl" />
          <div className="flex min-w-0 flex-col gap-1">
            <h1 id="perfil-nome" className="text-3xl leading-tight font-bold tracking-tight break-words">
              {nome}
            </h1>
            <p className="font-medium break-all text-muted-foreground">@{perfil.username}</p>
          </div>
        </div>
        {perfil.city && (
          <p className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="size-5 text-brand-text" />
            <span className="sr-only">Cidade:</span>
            <span>{nomeDaCidade(perfil.city)}</span>
          </p>
        )}
        <dl className="flex gap-8">
          <Contagem valor={perfil.followersCount ?? 0} singular="seguidor" plural="seguidores" />
          <Contagem valor={perfil.followingCount ?? 0} singular="seguindo" plural="seguindo" />
        </dl>
        {children}
      </section>
    </Card>
  )
}
