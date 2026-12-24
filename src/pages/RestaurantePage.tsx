import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { AvisoFixo } from '@/components/ui/aviso-fixo'
import { PaginaDoRestaurante } from '@/features/restaurantes/PaginaDoRestaurante'
import { QuemJaFoi } from '@/features/visitas/QuemJaFoi'

const tempoDoAviso = 4000

function AvisoDePublicacao() {
  const location = useLocation()
  const navigate = useNavigate()
  const [publicada] = useState(
    () => typeof location.state === 'object' && location.state !== null && location.state.publicada === true,
  )
  const [texto, setTexto] = useState<string>()

  useEffect(() => {
    if (!publicada) {
      return
    }
    const mostrar = window.setTimeout(() => setTexto('Visita publicada!'), 100)
    const esconder = window.setTimeout(() => setTexto(undefined), tempoDoAviso)
    return () => {
      window.clearTimeout(mostrar)
      window.clearTimeout(esconder)
    }
  }, [publicada])

  useEffect(() => {
    if (location.state?.publicada) {
      void navigate(location, {
        replace: true,
        preventScrollReset: true,
        state: { ...location.state, publicada: false },
      })
    }
  }, [location, navigate])

  return <AvisoFixo texto={texto} />
}

export function RestaurantePage() {
  const { id = '' } = useParams()
  return (
    <div className="flex flex-col gap-6">
      <AvisoDePublicacao key={id} />
      <PaginaDoRestaurante key={id} id={id} aoLado={<QuemJaFoi restauranteId={id} />} />
    </div>
  )
}
