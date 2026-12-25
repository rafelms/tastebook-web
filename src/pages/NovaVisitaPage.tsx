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
    <NovaVisitaForm
        key={recomecos}
        cabecalho={
          <>
            <Voltar padrao="/" />
            <h1 className="text-[length:min(2.875rem,17vw)] leading-none font-extrabold tracking-[-0.035em] lg:text-[3.5rem]">Nova visita</h1>
          </>
        }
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
  )
}
