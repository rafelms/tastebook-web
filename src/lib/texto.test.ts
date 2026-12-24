import { describe, expect, it } from 'vitest'
import { normalizarTexto } from './texto'

describe('normalizarTexto', () => {
  it('turns pasted tabs and line breaks into spaces', () => {
    expect(normalizarTexto('Ana\tLima')).toBe('Ana Lima')
    expect(normalizarTexto('Ana\nLima\rde\r\nSouza')).toBe('Ana Lima de Souza')
  })

  it('keeps the spaces the person typed', () => {
    expect(normalizarTexto(' Ana  ')).toBe(' Ana  ')
  })
})
