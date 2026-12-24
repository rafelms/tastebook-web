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
    <Card aria-hidden="true" className="p-6">
      <Skeleton className="mb-3 h-7 w-32" />
      <div className="flex flex-col gap-2">
        {opcoes.map(({ valor }) => (
          <Skeleton key={valor} className="h-12 rounded-full" />
        ))}
      </div>
    </Card>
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
    <Card className="p-6">
      <fieldset>
        <legend className="mb-3 text-xl font-bold">Aparência</legend>
        <div className="flex flex-col gap-2">
          {opcoes.map(({ valor, rotulo, icone: Icone }) => (
            <label
              key={valor}
              className="flex min-h-12 cursor-pointer items-center gap-3 rounded-full border border-input px-5 font-semibold transition-colors duration-200 hover:bg-secondary has-checked:border-primary has-checked:bg-secondary has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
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
              {escolhido === valor && <Check aria-hidden="true" className="size-5" />}
            </label>
          ))}
        </div>
      </fieldset>
    </Card>
  )
}
