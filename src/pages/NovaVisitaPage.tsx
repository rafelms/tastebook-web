import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Voltar } from '@/components/ui/voltar'
import { useAuth } from '@/features/contas/authContext'
import { NovaVisitaForm, type VisitaPublicada } from '@/features/visitas/NovaVisitaForm'
import { rascunhoParaDevolver } from '@/features/visitas/rascunho'
import { lerEstadoNovaVisita } from '@/lib/novaVisita'

export function NovaVisitaPage() {
  const { state, key } = useLocation()
  const usuarioId = useAuth().session?.user.id ?? ''
  const [inicial] = useState(() => lerEstadoNovaVisita(state))
  const [devolvido, setDevolvido] = useState(() => rascunhoParaDevolver(usuarioId, inicial, key))
  const [recomecos, setRecomecos] = useState(0)
  const navigate = useNavigate()

  function aoPublicar({ restauranteId, veioDaPaginaDele }: VisitaPublicada) {
    void navigate(`/r/${restauranteId}`, { replace: true, state: { publicada: true, entradaRepetida: veioDaPaginaDele } })
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-7">
      <Voltar padrao="/" />
      <h1 className="text-3xl font-bold tracking-tight lg:text-4xl">
        Nova <em className="text-brand-text">visita</em>
      </h1>
      <NovaVisitaForm
        key={recomecos}
        inicial={inicial}
        devolvido={devolvido}
        usuarioId={usuarioId}
        entrada={key}
        focarAoAbrir={recomecos > 0}
        onRecomecar={() => {
          setDevolvido(undefined)
          setRecomecos((atual) => atual + 1)
        }}
        onPublicada={aoPublicar}
      />
    </div>
  )
}
