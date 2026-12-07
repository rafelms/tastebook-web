import { describe, expect, it } from 'vitest'
import { destinoSeguro } from './destino'

describe('destinoSeguro', () => {
  it('returns the saved internal path', () => {
    expect(destinoSeguro({ from: '/u/ana.silva?aba=1' }, '/')).toBe('/u/ana.silva?aba=1')
  })

  it('falls back for missing, external or login paths', () => {
    expect(destinoSeguro(null, '/')).toBe('/')
    expect(destinoSeguro({ from: 'https://exemplo.com' }, '/')).toBe('/')
    expect(destinoSeguro({ from: '//exemplo.com' }, '/')).toBe('/')
    expect(destinoSeguro({ from: '/entrar' }, '/perfil')).toBe('/perfil')
  })
})
