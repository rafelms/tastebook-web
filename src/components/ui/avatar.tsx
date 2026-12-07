import { cn } from '@/lib/utils'

const tons = ['bg-brand text-ink', 'bg-mustard text-ink', 'bg-sage text-ink', 'bg-accent text-accent-foreground']

type AvatarProps = {
  nome: string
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

function tomPara(nome: string) {
  const soma = [...nome].reduce((total, letra) => total + letra.charCodeAt(0), 0)
  return tons[soma % tons.length]
}

export function Avatar({ nome, className }: AvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('inline-flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-bold', tomPara(nome), className)}
    >
      {iniciais(nome)}
    </span>
  )
}
