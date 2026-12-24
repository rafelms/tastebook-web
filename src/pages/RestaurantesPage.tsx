import { ListaRestaurantes } from '@/features/restaurantes/ListaRestaurantes'
import { useEquipe } from './useEquipe'

export function RestaurantesPage() {
  const { avisar, onSemPermissao } = useEquipe()
  return <ListaRestaurantes onAviso={avisar} onSemPermissao={onSemPermissao} />
}
