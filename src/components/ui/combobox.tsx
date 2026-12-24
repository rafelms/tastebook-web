import { X, type LucideIcon } from 'lucide-react'
import { useId, useState, type KeyboardEvent, type Ref } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'

type ComboboxProps = {
  rotulo: string
  rotuloDaLista: string
  rotuloLimpar: string
  icone: LucideIcon
  texto: string
  opcoes: { id: number; rotulo: string }[]
  podeMostrar: boolean
  status: string
  onTexto: (texto: string) => void
  onEscolher: (indice: number) => void
  onLimpar: () => void
  maxLength?: number
  placeholder?: string
  descricao?: string
  erro?: string
  inputRef?: Ref<HTMLInputElement>
}

export function Combobox({
  rotulo,
  rotuloDaLista,
  rotuloLimpar,
  icone: Icone,
  texto,
  opcoes,
  podeMostrar,
  status: statusDaBusca,
  onTexto,
  onEscolher,
  onLimpar,
  maxLength,
  placeholder,
  descricao,
  erro,
  inputRef,
}: ComboboxProps) {
  const id = useId()
  const listaId = `${id}-lista`
  const descricaoId = `${id}-descricao`
  const erroId = `${id}-erro`
  const [aberto, setAberto] = useState(false)
  const [ativo, setAtivo] = useState(-1)
  const mostrarLista = aberto && podeMostrar
  const status = mostrarLista ? statusDaBusca : ''

  function escolher(indice: number) {
    onEscolher(indice)
    setAberto(false)
    setAtivo(-1)
  }

  function mover(passo: number) {
    if (opcoes.length === 0) {
      return
    }
    setAberto(true)
    setAtivo((atual) => Math.min(Math.max(atual + passo, 0), opcoes.length - 1))
  }

  function aoTeclar(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault()
      mover(1)
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault()
      mover(-1)
    } else if (evento.key === 'Enter' && mostrarLista && opcoes[ativo]) {
      evento.preventDefault()
      escolher(ativo)
    } else if (evento.key === 'Escape') {
      if (mostrarLista) {
        evento.preventDefault()
        setAberto(false)
      } else if (texto) {
        evento.preventDefault()
        onLimpar()
      }
    }
  }

  const opcaoAtiva = mostrarLista && ativo >= 0 && opcoes[ativo] ? `${listaId}-${ativo}` : undefined
  const descritores = [descricao ? descricaoId : '', erro ? erroId : ''].filter(Boolean).join(' ') || undefined

  return (
    <Field>
      <FieldLabel htmlFor={id}>{rotulo}</FieldLabel>
      {descricao && <FieldDescription id={descricaoId}>{descricao}</FieldDescription>}
      <div className="relative">
        <Icone aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground" />
        <Input
          ref={inputRef}
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={mostrarLista}
          aria-controls={listaId}
          aria-activedescendant={opcaoAtiva}
          aria-invalid={erro ? true : undefined}
          aria-describedby={descritores}
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          maxLength={maxLength}
          placeholder={placeholder}
          className={cn('pl-12', texto && 'pr-14')}
          value={texto}
          onChange={(evento) => {
            onTexto(evento.target.value)
            setAberto(true)
            setAtivo(-1)
          }}
          onFocus={() => setAberto(true)}
          onBlur={() => setAberto(false)}
          onKeyDown={aoTeclar}
        />
        {texto && (
          <button
            type="button"
            aria-label={rotuloLimpar}
            className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-secondary hover:text-foreground"
            onClick={onLimpar}
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        )}
        <div
          className={cn(
            'absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-input bg-popover text-popover-foreground',
            !mostrarLista && 'hidden',
          )}
        >
          <ul id={listaId} role="listbox" aria-label={rotuloDaLista} className="max-h-72 overflow-y-auto p-1">
            {opcoes.map((opcao, indice) => (
              <li
                key={opcao.id}
                id={`${listaId}-${indice}`}
                role="option"
                aria-selected={indice === ativo}
                className="flex min-h-11 cursor-pointer items-center rounded-xl px-4 py-2 text-base aria-selected:bg-secondary hover:bg-secondary"
                onMouseDown={(evento) => evento.preventDefault()}
                onClick={() => escolher(indice)}
              >
                {opcao.rotulo}
              </li>
            ))}
          </ul>
          {opcoes.length === 0 && (
            <p aria-hidden="true" className="px-5 py-3 text-sm text-muted-foreground">
              {status}
            </p>
          )}
        </div>
      </div>
      <p aria-live="polite" className="sr-only">
        {status}
      </p>
      <FieldError id={erroId}>{erro}</FieldError>
    </Field>
  )
}
