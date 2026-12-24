import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { destinoAposLogin, destinoSeguro, esquecerDestino, guardarDestino } from './destino'

describe('destinoSeguro', () => {
  it('returns the saved internal path', () => {
    expect(destinoSeguro({ from: '/u/ana.silva?aba=1' }, '/')).toBe('/u/ana.silva?aba=1')
  })

  it('falls back for missing, external or login paths', () => {
    expect(destinoSeguro(null, '/')).toBe('/')
    expect(destinoSeguro({ from: 'https://exemplo.com' }, '/')).toBe('/')
    expect(destinoSeguro({ from: '//exemplo.com' }, '/')).toBe('/')
    expect(destinoSeguro({ from: '/\\exemplo.com' }, '/')).toBe('/')
    expect(destinoSeguro({ from: '/entrar' }, '/perfil')).toBe('/perfil')
  })
})

describe('destinoAposLogin', () => {
  beforeEach(() => sessionStorage.clear())

  it('prefers the path from the navigation state', () => {
    guardarDestino('/u/bia')
    expect(destinoAposLogin({ from: '/ranking' }, '/')).toBe('/ranking')
  })

  it('uses the path saved before leaving for Google until it is forgotten', () => {
    guardarDestino('/u/bia')
    expect(destinoAposLogin(null, '/')).toBe('/u/bia')
    expect(destinoAposLogin(null, '/')).toBe('/u/bia')
    esquecerDestino()
    expect(destinoAposLogin(null, '/')).toBe('/')
  })

  it('ignores an unsafe saved path', () => {
    guardarDestino('https://exemplo.com')
    expect(destinoAposLogin(null, '/')).toBe('/')
  })
})

describe('destino with blocked sessionStorage', () => {
  afterEach(() => vi.restoreAllMocks())

  const bloqueios = {
    access: () =>
      vi.spyOn(window, 'sessionStorage', 'get').mockImplementation(() => {
        throw new DOMException('bloqueado', 'SecurityError')
      }),
    'read, write and removal': () =>
      (['getItem', 'setItem', 'removeItem'] as const).forEach((metodo) =>
        vi.spyOn(Storage.prototype, metodo).mockImplementation(() => {
          throw new DOMException('bloqueado', 'SecurityError')
        }),
      ),
  }

  it.each(Object.entries(bloqueios))('does not throw when %s fails', (_nome, bloquear) => {
    bloquear()

    expect(() => guardarDestino('/u/bia')).not.toThrow()
    expect(() => esquecerDestino()).not.toThrow()
    expect(destinoAposLogin(null, '/')).toBe('/')
    expect(destinoAposLogin({ from: '/ranking' }, '/')).toBe('/ranking')
  })
})
