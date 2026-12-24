import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { Voltar } from '@/components/ui/voltar'
import { NovaVisitaForm, type VisitaPublicada } from '@/features/visitas/NovaVisitaForm'
import { lerEstadoNovaVisita } from '@/lib/novaVisita'

export function NovaVisitaPage() {
  const { state } = useLocation()
  const [inicial] = useState(() => lerEstadoNovaVisita(state))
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
      <NovaVisitaForm inicial={inicial} onPublicada={aoPublicar} />
    </div>
  )
}
