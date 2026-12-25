import { Check } from 'lucide-react'
import { useId } from 'react'
import { Avatar } from '@/components/ui/avatar'
import { avatarCores } from '@/components/ui/avatar-cores'
import { FieldError } from '@/components/ui/field'
import { cn } from '@/lib/utils'

type CorAvatarPickerProps = {
  valor: number
  onChange: (cor: number) => void
  nome: string
  erro?: string
}

export function CorAvatarPicker({ valor, onChange, nome, erro }: CorAvatarPickerProps) {
  const nomeDoGrupo = useId()
  const erroId = `${nomeDoGrupo}-erro`

  return (
    <fieldset className="flex flex-col gap-3" aria-describedby={erro ? erroId : undefined}>
      <legend className="mb-3 text-base font-semibold">Cor do avatar</legend>
      <div className="flex items-center gap-4">
        <Avatar nome={nome.trim() || '?'} cor={valor} className="size-[min(4rem,20vw)] text-[length:min(1.25rem,6.25vw)]" />
        <p className="text-sm text-muted-foreground">Seu avatar mostra as iniciais do seu nome nessa cor.</p>
      </div>
      <div className="grid grid-cols-4 justify-items-start gap-[min(0.75rem,3.75vw)] sm:grid-cols-8 sm:gap-2">
        {avatarCores.map((cor, indice) => (
          <label key={cor.nome} className="relative cursor-pointer">
            <input
              type="radio"
              name={nomeDoGrupo}
              value={indice}
              checked={valor === indice}
              onChange={() => onChange(indice)}
              className="peer sr-only scroll-mt-2 scroll-mb-14"
            />
            <span
              aria-hidden="true"
              className={cn(
                'flex size-[min(2.75rem,16vw)] items-center justify-center rounded-full ring-offset-2 ring-offset-background transition-shadow duration-200 peer-checked:ring-3 peer-checked:ring-foreground peer-focus-visible:outline-3 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring',
                cor.classe,
              )}
            >
              {valor === indice && <Check className="size-5" />}
            </span>
            <span className="sr-only">{cor.nome}</span>
          </label>
        ))}
      </div>
      <FieldError id={erroId}>{erro}</FieldError>
    </fieldset>
  )
}
