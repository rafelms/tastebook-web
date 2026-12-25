import { cn } from '@/lib/utils'
import { avatarCores, tomDoAvatar } from './avatar-cores'

type AvatarProps = {
  nome: string
  cor?: number
  className?: string
}

function iniciais(nome: string) {
  return nome
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((parte) => parte[0]?.toUpperCase())
    .join('')
}

export function Avatar({ nome, cor, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="avatar"
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold',
        avatarCores[tomDoAvatar(nome, cor)]?.classe,
        className,
      )}
    >
      {iniciais(nome)}
    </span>
  )
}
