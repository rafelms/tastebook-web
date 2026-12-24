import { describe, expect, it } from 'vitest'
import { erroDaSenha, erroDoEmail, erroDoNome, erroDoUsuario, normalizarUsuario } from './validacao'

describe('validação das contas', () => {
  it('normalizes the username like the API', () => {
    expect(normalizarUsuario('@Ana Silva')).toBe('anasilva')
  })

  it('accepts only the username format of the API', () => {
    expect(erroDoUsuario('ana.silva_1')).toBeUndefined()
    expect(erroDoUsuario('an')).toMatch('3 a 30')
    expect(erroDoUsuario('ana-silva')).toMatch('3 a 30')
    expect(erroDoUsuario('')).toBe('Escolha um @usuário.')
  })

  it('requires a name of up to 60 characters', () => {
    expect(erroDoNome('  ')).toBe('Digite seu nome.')
    expect(erroDoNome('a'.repeat(61))).toMatch('60')
    expect(erroDoNome('Ana')).toBeUndefined()
  })

  it('checks email and password', () => {
    expect(erroDoEmail('ana@')).toMatch('e-mail válido')
    expect(erroDoEmail('ana@exemplo.com')).toBeUndefined()
    expect(erroDaSenha('1234567', true)).toMatch('pelo menos 8')
    expect(erroDaSenha('1234567', false)).toBeUndefined()
  })
})
