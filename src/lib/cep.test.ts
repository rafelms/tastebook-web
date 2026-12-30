import { describe, expect, it } from 'vitest'
import { cepDoTexto, digitosDoCep, erroDoCep, formatarCep, posicaoDoCursor } from '@/lib/cep'

describe('formatarCep', () => {
  it('puts the hyphen after the fifth digit, as the person types', () => {
    expect(formatarCep('7')).toBe('7')
    expect(formatarCep('77001')).toBe('77001')
    expect(formatarCep('770012')).toBe('77001-2')
    expect(formatarCep('77001234')).toBe('77001-234')
  })

  it('accepts a pasted CEP with or without the hyphen and any other symbols', () => {
    expect(formatarCep('77001-234')).toBe('77001-234')
    expect(formatarCep(' 77.001-234 ')).toBe('77001-234')
  })

  it('keeps only the first eight digits', () => {
    expect(formatarCep('770012345678')).toBe('77001-234')
  })

  it('drops letters and returns an empty text when there are no digits', () => {
    expect(formatarCep('abc')).toBe('')
  })
})

describe('digitosDoCep', () => {
  it('returns the digits only', () => {
    expect(digitosDoCep('77001-234')).toBe('77001234')
  })
})

describe('posicaoDoCursor', () => {
  it('keeps the caret after the digit being typed when the hyphen comes in later', () => {
    expect(posicaoDoCursor('770012', 6, '77001-2')).toBe(7)
  })

  it('keeps the caret in the middle when a digit is typed there', () => {
    expect(posicaoDoCursor('797001-234', 2, '79700-123')).toBe(2)
  })

  it('keeps the caret before the hyphen when a digit is removed just before it', () => {
    expect(posicaoDoCursor('77001234', 5, '77001-234')).toBe(5)
  })

  it('goes back to the start when there is no digit before the caret', () => {
    expect(posicaoDoCursor('-77001234', 1, '77001-234')).toBe(0)
  })

  it('goes to the end when the caret is after every digit', () => {
    expect(posicaoDoCursor('77001-2345', 10, '77001-234')).toBe(9)
  })
})

describe('erroDoCep', () => {
  it('asks for the CEP when it is empty', () => {
    expect(erroDoCep('')).toBe('Digite o CEP.')
    expect(erroDoCep('   ')).toBe('Digite o CEP.')
  })

  it('asks for the eight digits when the CEP is incomplete', () => {
    expect(erroDoCep('7700')).toBe('Digite os 8 números do CEP.')
    expect(erroDoCep('77001-23')).toBe('Digite os 8 números do CEP.')
  })

  it('refuses 77000000 and 77000-000', () => {
    expect(erroDoCep('77000000')).toBe('Digite um CEP válido.')
    expect(erroDoCep('77000-000')).toBe('Digite um CEP válido.')
  })

  it('accepts a complete CEP, with or without the hyphen', () => {
    expect(erroDoCep('77001-234')).toBeUndefined()
    expect(erroDoCep('77001234')).toBeUndefined()
  })
})

describe('cepDoTexto', () => {
  it('finds a complete CEP inside a longer text, with or without the hyphen', () => {
    expect(cepDoTexto('Quadra 102, 77001-234')).toBe('77001234')
    expect(cepDoTexto('Quadra 102 77001234 fundos')).toBe('77001234')
  })

  it('does not take a CEP that touches other digits', () => {
    expect(cepDoTexto('1770012345')).toBeUndefined()
    expect(cepDoTexto('77001-2345')).toBeUndefined()
  })

  it('finds nothing when there is no complete CEP', () => {
    expect(cepDoTexto('Quadra 102')).toBeUndefined()
    expect(cepDoTexto(' 77.001-234 ')).toBeUndefined()
  })
})
