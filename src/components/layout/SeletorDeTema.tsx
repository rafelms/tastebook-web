import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { useId, useState } from 'react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { escolherTema, temaAtual, type Tema } from '@/lib/tema'

const opcoes = [
  { valor: 'claro', rotulo: 'Claro', icone: Sun },
  { valor: 'escuro', rotulo: 'Escuro', icone: Moon },
  { valor: 'sistema', rotulo: 'Seguir o sistema', icone: Monitor },
] satisfies { valor: Tema; rotulo: string; icone: typeof Sun }[]

export function EsqueletoDoSeletorDeTema() {
  return (
    <div aria-hidden="true">
      <Skeleton className="mb-3 h-7 w-32" />
      <Card className="divide-y divide-border">
        {opcoes.map(({ valor }) => (
          <div key={valor} className="flex h-14 items-center px-(--margem)">
            <Skeleton className="h-5 w-40" />
          </div>
        ))}
      </Card>
    </div>
  )
}

export function SeletorDeTema() {
  const nomeDoGrupo = useId()
  const [escolhido, setEscolhido] = useState(temaAtual)

  function escolher(tema: Tema) {
    escolherTema(tema)
    setEscolhido(tema)
  }

  return (
    <fieldset className="min-w-0">
      <legend className="mb-3 text-[1.375rem] leading-7 font-bold tracking-tight">Aparência</legend>
      <Card className="divide-y divide-border overflow-visible">
        {opcoes.map(({ valor, rotulo, icone: Icone }) => (
          <label
            key={valor}
            className="flex min-h-14 cursor-pointer items-center gap-3 px-(--margem) font-semibold transition-colors duration-200 first:rounded-t-2xl last:rounded-b-2xl hover:bg-secondary has-focus-visible:outline-3 has-focus-visible:-outline-offset-3 has-focus-visible:outline-ring"
          >
            <input
              type="radio"
              name={nomeDoGrupo}
              value={valor}
              checked={escolhido === valor}
              onChange={() => escolher(valor)}
              className="peer sr-only lg:scroll-mt-2 lg:scroll-mb-14"
            />
            <Icone aria-hidden="true" className="size-5" />
            <span className="flex-1">{rotulo}</span>
            {escolhido === valor && <Check aria-hidden="true" className="size-5 text-brand-text" />}
          </label>
        ))}
      </Card>
    </fieldset>
  )
}
