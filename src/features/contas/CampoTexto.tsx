import { useId, type ComponentProps, type ReactNode } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

type CampoTextoProps = Omit<ComponentProps<'input'>, 'id'> & {
  rotulo: string
  descricao?: ReactNode
  erro?: string
  status?: ReactNode
  inicio?: ReactNode
  fim?: ReactNode
}

export function CampoTexto({ rotulo, descricao, erro, status, inicio, fim, ...props }: CampoTextoProps) {
  const id = useId()
  const descricaoId = `${id}-descricao`
  const statusId = `${id}-status`
  const erroId = `${id}-erro`
  const descritores = [descricao ? descricaoId : '', status !== undefined ? statusId : '', erro ? erroId : '']
    .filter(Boolean)
    .join(' ')

  return (
    <Field>
      <FieldLabel htmlFor={id}>{rotulo}</FieldLabel>
      {descricao && <FieldDescription id={descricaoId}>{descricao}</FieldDescription>}
      <div className="relative">
        {inicio}
        <Input id={id} aria-invalid={erro ? true : undefined} aria-describedby={descritores || undefined} {...props} />
        {fim}
      </div>
      {status !== undefined && (
        <div id={statusId} aria-live="polite" className="text-sm empty:hidden">
          {status}
        </div>
      )}
      <FieldError id={erroId}>{erro}</FieldError>
    </Field>
  )
}
