import { describe, expect, it } from 'vitest'
import { lerCoordenada, lerPar, textoDaCoordenada } from './coordenadas'

describe('coordenadas', () => {
  it.each([
    ['-10.184000', -10.184],
    ['-10,184', -10.184],
    ['−10,184', -10.184],
    [' 48 ', 48],
  ])('reads %s as one number', (texto, valor) => {
    expect(lerCoordenada(texto, 90)).toBe(valor)
    expect(lerPar(texto)).toBeUndefined()
  })

  it.each(['', 'abc', '-', '10.1.2', '91', '-90.1'])('refuses "%s"', (texto) => {
    expect(lerCoordenada(texto, 90)).toBeUndefined()
  })

  it.each([
    ['-10.184000, -48.333000', ['-10.184000', '-48.333000']],
    ['-10.184,-48.333', ['-10.184', '-48.333']],
    ['-10,184, -48,333', ['-10,184', '-48,333']],
    ['(-10.184, -48.333)', ['-10.184', '-48.333']],
    ['-10.184,\t-48.333\n', ['-10.184', '-48.333']],
  ])('splits the pair %s', (texto, par) => {
    expect(lerPar(texto)).toEqual(par)
  })

  it('writes a small number without exponent', () => {
    expect(textoDaCoordenada(0.0000001)).toBe('0.0000001')
    expect(textoDaCoordenada(undefined)).toBe('')
  })
})
