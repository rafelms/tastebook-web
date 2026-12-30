import { formatarCep } from '@/lib/cep'
import { nomeDaCidade } from '@/lib/cidades'
import type { DetalheDoRestaurante } from '@/lib/restaurantes'

type LocalNoMapa = Pick<DetalheDoRestaurante, 'name' | 'address' | 'neighborhood' | 'city' | 'postalCode'>

export function linkDoGoogleMaps({ name, address, neighborhood, city, postalCode }: LocalNoMapa) {
  const texto = [name, address, neighborhood, city && nomeDaCidade(city), postalCode && formatarCep(postalCode)]
    .map((parte) => parte?.trim())
    .filter(Boolean)
    .join(', ')
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(texto)}`
}
