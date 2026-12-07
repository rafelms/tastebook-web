import { cn } from '@/lib/utils'
import { avatarCores } from './avatar-cores'

const tonsAutomaticos = 4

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

function indiceDoNome(nome: string) {
  const soma = [...nome].reduce((total, letra) => total + letra.charCodeAt(0), 0)
  return soma % tonsAutomaticos
}

function classeDaCor(nome: string, cor?: number) {
  const indice = cor !== undefined && avatarCores[cor] ? cor : indiceDoNome(nome)
  return avatarCores[indice]?.classe
}

export function Avatar({ nome, cor, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      data-slot="avatar"
      className={cn(
        'inline-flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold',
        classeDaCor(nome, cor),
        className,
      )}
    >
      {iniciais(nome)}
    </span>
  )
}
