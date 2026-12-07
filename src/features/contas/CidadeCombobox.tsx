import { MapPin, X } from 'lucide-react'
import { useId, useState, type KeyboardEvent, type Ref } from 'react'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { mensagemDoErro } from '@/lib/apiError'
import { cn } from '@/lib/utils'
import type { Cidade } from './api'
import { useBuscarCidades } from './hooks'
import { nomeDaCidade, type CampoCidade } from './useCampoCidade'
import { useDebouncedValue } from './useDebouncedValue'

const minimoDeLetras = 2
const maximoDeLetras = 60

type CidadeComboboxProps = {
  campo: CampoCidade
  erro?: string
  descricao?: string
  inputRef?: Ref<HTMLInputElement>
}

function textoDoStatus(buscando: boolean, erro: unknown, total: number) {
  if (erro) {
    return mensagemDoErro(erro)
  }
  if (buscando && total === 0) {
    return 'Buscando cidades…'
  }
  if (total === 0) {
    return 'Nenhuma cidade encontrada. Confira o nome.'
  }
  return total === 1 ? '1 cidade encontrada.' : `${total} cidades encontradas.`
}

export function CidadeCombobox({ campo, erro, descricao, inputRef }: CidadeComboboxProps) {
  const id = useId()
  const listaId = `${id}-lista`
  const descricaoId = `${id}-descricao`
  const erroId = `${id}-erro`
  const [aberto, setAberto] = useState(false)
  const [ativo, setAtivo] = useState(-1)

  const termo = useDebouncedValue(campo.texto.trim(), 300)
  const podeBuscar = campo.cidade === null && termo.length >= minimoDeLetras
  const busca = useBuscarCidades(termo, podeBuscar)
  const cidades = podeBuscar ? (busca.data ?? []) : []
  const mostrarLista = aberto && podeBuscar
  const status = mostrarLista ? textoDoStatus(busca.isFetching, busca.error, cidades.length) : ''

  function escolher(cidade: Cidade) {
    campo.escolher(cidade)
    setAberto(false)
    setAtivo(-1)
  }

  function mover(passo: number) {
    if (cidades.length === 0) {
      return
    }
    setAberto(true)
    setAtivo((atual) => Math.min(Math.max(atual + passo, 0), cidades.length - 1))
  }

  function aoTeclar(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === 'ArrowDown') {
      evento.preventDefault()
      mover(1)
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault()
      mover(-1)
    } else if (evento.key === 'Enter' && mostrarLista && cidades[ativo]) {
      evento.preventDefault()
      escolher(cidades[ativo])
    } else if (evento.key === 'Escape') {
      if (mostrarLista) {
        evento.preventDefault()
        setAberto(false)
      } else if (campo.texto) {
        evento.preventDefault()
        campo.escolher(null)
      }
    }
  }

  const opcaoAtiva = mostrarLista && ativo >= 0 && cidades[ativo] ? `${listaId}-${ativo}` : undefined
  const descritores = [descricao ? descricaoId : '', erro ? erroId : ''].filter(Boolean).join(' ') || undefined

  return (
    <Field>
      <FieldLabel htmlFor={id}>Cidade</FieldLabel>
      {descricao && <FieldDescription id={descricaoId}>{descricao}</FieldDescription>}
      <div className="relative">
        <MapPin aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground" />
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
          maxLength={maximoDeLetras}
          placeholder="Digite 2 letras ou mais"
          className={cn('pl-12', campo.texto && 'pr-14')}
          value={campo.texto}
          onChange={(evento) => {
            campo.digitar(evento.target.value)
            setAberto(true)
            setAtivo(-1)
          }}
          onFocus={() => setAberto(true)}
          onBlur={() => setAberto(false)}
          onKeyDown={aoTeclar}
        />
        {campo.texto && (
          <button
            type="button"
            aria-label="Limpar cidade"
            className="absolute top-1/2 right-0.5 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors duration-200 hover:bg-secondary hover:text-foreground"
            onClick={() => campo.escolher(null)}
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
          <ul id={listaId} role="listbox" aria-label="Cidades encontradas" className="max-h-72 overflow-y-auto p-1">
            {cidades.map((cidade, indice) => (
              <li
                key={cidade.id}
                id={`${listaId}-${indice}`}
                role="option"
                aria-selected={indice === ativo}
                className="flex min-h-11 cursor-pointer items-center rounded-xl px-4 py-2 text-base aria-selected:bg-secondary hover:bg-secondary"
                onMouseDown={(evento) => evento.preventDefault()}
                onClick={() => escolher(cidade)}
              >
                {nomeDaCidade(cidade)}
              </li>
            ))}
          </ul>
          {cidades.length === 0 && (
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
