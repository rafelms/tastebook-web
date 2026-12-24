import { useParams } from 'react-router'
import { PaginaDoRestaurante } from '@/features/restaurantes/PaginaDoRestaurante'
import { QuemJaFoi } from '@/features/visitas/QuemJaFoi'

export function RestaurantePage() {
  const { id = '' } = useParams()
  return <PaginaDoRestaurante key={id} id={id} aoLado={<QuemJaFoi restauranteId={id} />} />
}
