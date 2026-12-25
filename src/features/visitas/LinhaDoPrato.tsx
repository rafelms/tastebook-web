import { useQuery } from '@tanstack/react-query'
import { Check, Plus, X } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { Card } from '@/components/ui/card'
import { FieldError } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { formatDecimos } from '@/lib/format'
import { chavesDoRestaurante, listarPratos } from '@/lib/restaurantes'
import { normalizarTexto } from '@/lib/texto'
import { useDebouncedValue } from '@/lib/useDebouncedValue'
import { useFecharAoSair } from '@/lib/useFecharAoSair'
import { cn } from '@/lib/utils'
import { chaveDoNome, maximoDaNota, maximoDoNomeDoPrato, type LinhaDePrato } from './pratos'

type LinhaDoPratoProps = {
  linha: LinhaDePrato
  numero: number
  restauranteId?: string
  aberta: boolean
  erroDoNome?: string
  erroDaNota?: string
  onMudar: (troca: Partial<LinhaDePrato>) => void
  onAbrir: () => void
  onFechar: () => void
  onRemover: () => void
}

export function LinhaDoPrato({
  linha,
  numero,
  restauranteId,
  aberta,
  erroDoNome,
  erroDaNota,
  onMudar,
  onAbrir,
  onFechar,
  onRemover,
}: LinhaDoPratoProps) {
  const id = useId()
  const listaId = `${id}-lista`
  const [ativo, setAtivo] = useState(-1)
  const nome = linha.nome.trim()
  const termo = useDebouncedValue(nome, 300)
  const sugestoes = useQuery({
    queryKey: chavesDoRestaurante.sugestoes(restauranteId ?? '', termo),
    queryFn: () => listarPratos(restauranteId ?? '', 0, termo),
    enabled: aberta && Boolean(restauranteId) && termo.length > 0,
    retry: false,
  })
  const respondeu = termo === nome && (sugestoes.isSuccess || sugestoes.isError)
  const encontrados = respondeu ? (sugestoes.data?.items ?? []) : []
  const listaCompleta = sugestoes.isSuccess && (sugestoes.data.totalItems ?? 0) <= (sugestoes.data.items?.length ?? 0)
  const jaExiste = encontrados.some((prato) => chaveDoNome(prato.name ?? '') === chaveDoNome(nome))
  const opcoes = respondeu ? [
    ...encontrados.map((prato) => ({
      nome: prato.name ?? '',
      nota: prato.rating == null ? 'sem nota' : `nota ${formatDecimos(prato.rating)}`,
      novo: false,
    })),
    ...(jaExiste ? [] : [{ nome, nota: '', novo: true }]),
  ] : []
  const mostrar = aberta && Boolean(restauranteId) && nome.length > 0 && opcoes.length > 0
  const sairDoCampo = useFecharAoSair(() => {
    setAtivo(-1)
    onFechar()
  })
  const assinatura = opcoes.map((opcao) => opcao.nome).join('\n')
  const [assinaturaVista, setAssinaturaVista] = useState(assinatura)
  const linhaRef = useRef<HTMLLIElement>(null)

  if (assinaturaVista !== assinatura) {
    setAssinaturaVista(assinatura)
    setAtivo(-1)
  }

  useEffect(() => {
    if (mostrar) {
      linhaRef.current?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [mostrar, assinatura])

  useEffect(() => {
    if (mostrar && ativo >= 0) {
      document.getElementById(`${listaId}-${ativo}`)?.scrollIntoView?.({ block: 'nearest' })
    }
  }, [mostrar, ativo, listaId])

  function escolher(escolhido: string) {
    onMudar({ nome: escolhido })
    onFechar()
    setAtivo(-1)
  }

  function aoTeclar(evento: KeyboardEvent<HTMLInputElement>) {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault()
      onAbrir()
      setAtivo((atual) => Math.min(Math.max(atual + (evento.key === 'ArrowDown' ? 1 : -1), 0), opcoes.length - 1))
    } else if (evento.key === 'Enter' && mostrar && opcoes[ativo]) {
      evento.preventDefault()
      escolher(opcoes[ativo].nome)
    } else if (evento.key === 'Escape' && mostrar) {
      evento.preventDefault()
      setAtivo(-1)
      onFechar()
    }
  }

  return (
    <li ref={linhaRef} data-slot="field" className="flex flex-col gap-2">
      <div className="grid grid-cols-[minmax(0,1fr)_min(4.75rem,24vw)_min(2.75rem,14vw)] items-center gap-[min(0.5rem,2.5vw)]">
        <Input
          role="combobox"
          aria-label={`Nome do prato ${numero}`}
          aria-autocomplete="list"
          aria-expanded={mostrar}
          aria-controls={listaId}
          aria-activedescendant={mostrar && opcoes[ativo] ? `${listaId}-${ativo}` : undefined}
          aria-invalid={erroDoNome ? true : undefined}
          aria-describedby={erroDoNome ? `${id}-erro-nome` : undefined}
          data-linha={linha.id}
          data-campo="nome"
          autoComplete="off"
          maxLength={maximoDoNomeDoPrato}
          placeholder="Nome do prato"
          className="px-[min(1rem,5vw)]"
          value={linha.nome}
          onChange={(evento) => {
            onMudar({ nome: normalizarTexto(evento.target.value) })
            onAbrir()
            setAtivo(-1)
          }}
          onKeyDown={aoTeclar}
          onBlur={(evento) => sairDoCampo(evento.currentTarget)}
        />
        <Input
          aria-label={`Nota do prato ${numero}`}
          aria-invalid={erroDaNota ? true : undefined}
          aria-describedby={erroDaNota ? `${id}-erro-nota` : undefined}
          data-linha={linha.id}
          data-campo="nota"
          inputMode="decimal"
          autoComplete="off"
          maxLength={maximoDaNota}
          placeholder="0 a 10"
          className="px-[min(0.5rem,2.5vw)] text-center"
          value={linha.nota}
          onChange={(evento) => onMudar({ nota: evento.target.value })}
        />
        <button
          type="button"
          aria-label={`Remover prato ${numero}`}
          onClick={onRemover}
          className="flex size-[min(2.75rem,14vw)] cursor-pointer items-center justify-center rounded-full transition-colors duration-200 hover:bg-secondary"
        >
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <Card className={cn('border-input p-1', !mostrar && 'hidden')} onMouseDown={(evento) => evento.preventDefault()}>
        <ul
          id={listaId}
          role="listbox"
          tabIndex={-1}
          aria-label={`Sugestões para o prato ${numero}`}
          className="max-h-[min(18rem,40dvh)] overflow-y-auto"
        >
          {mostrar &&
            opcoes.map((opcao, indice) => (
              <li
                key={opcao.novo ? 'novo' : opcao.nome}
                id={`${listaId}-${indice}`}
                role="option"
                aria-selected={indice === ativo}
                onClick={() => escolher(opcao.nome)}
                className={cn(
                  'flex min-h-12 cursor-pointer items-center gap-2 rounded-xl px-3.5 wrap-anywhere hover:bg-secondary aria-selected:bg-secondary aria-selected:outline-3 aria-selected:-outline-offset-3 aria-selected:outline-ring aria-selected:outline-solid',
                  opcao.novo ? 'sticky bottom-0 bg-secondary font-semibold' : 'scroll-mb-12',
                )}
              >
                {opcao.novo ? (
                  <>
                    {listaCompleta ? (
                      <Plus aria-hidden="true" className="size-5 shrink-0" />
                    ) : (
                      <Check aria-hidden="true" className="size-5 shrink-0" />
                    )}
                    <span className="min-w-0">
                      {listaCompleta ? 'Cadastrar' : 'Usar'} “{opcao.nome}”
                    </span>
                  </>
                ) : (
                  <>
                    <span className="min-w-0 flex-1">{opcao.nome}</span>
                    <span className="text-sm whitespace-nowrap text-muted-foreground">{opcao.nota}</span>
                  </>
                )}
              </li>
            ))}
        </ul>
      </Card>
      <FieldError id={`${id}-erro-nome`}>{erroDoNome}</FieldError>
      <FieldError id={`${id}-erro-nota`}>{erroDaNota}</FieldError>
    </li>
  )
}
