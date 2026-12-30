import { describe, expect, it, vi } from 'vitest'
import { linkDoGoogleMaps } from './googleMaps'

vi.mock('@/lib/api', () => import('@/test/apiMock'))

const restaurante = {
  name: 'Cantina Aurora',
  address: 'Rua das Figueiras, 120',
  neighborhood: 'Pinheiros',
  city: { id: 1721000, name: 'Palmas', state: 'TO' },
  postalCode: '77001000',
}

const textoDe = (link: string) => new URL(link).searchParams.get('query')

describe('Google Maps link', () => {
  it('searches name, address, neighborhood, city with state and formatted CEP', () => {
    const link = linkDoGoogleMaps(restaurante)

    expect(link).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/)
    expect(textoDe(link)).toBe('Cantina Aurora, Rua das Figueiras, 120, Pinheiros, Palmas, TO, 77001-000')
  })

  it('encodes accents, "&" and "#" so the whole name stays in the query', () => {
    const link = linkDoGoogleMaps({ ...restaurante, name: 'Pão & Café #1' })

    expect(link).toContain('query=P%C3%A3o%20%26%20Caf%C3%A9%20%231%2C%20Rua')
    expect(textoDe(link)).toBe('Pão & Café #1, Rua das Figueiras, 120, Pinheiros, Palmas, TO, 77001-000')
    expect(new URL(link).hash).toBe('')
  })

  it.each([
    ['CEP', { postalCode: undefined }, 'Cantina Aurora, Rua das Figueiras, 120, Pinheiros, Palmas, TO'],
    ['neighborhood', { neighborhood: '   ' }, 'Cantina Aurora, Rua das Figueiras, 120, Palmas, TO, 77001-000'],
    ['address', { address: '' }, 'Cantina Aurora, Pinheiros, Palmas, TO, 77001-000'],
  ])('skips a missing or blank %s without leaving a loose comma', (_, semAParte, texto) => {
    expect(textoDe(linkDoGoogleMaps({ ...restaurante, ...semAParte }))).toBe(texto)
  })
})
