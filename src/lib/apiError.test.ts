import { describe, expect, it } from 'vitest'
import { ApiError, errosDosCampos, lerProblemDetail, mensagemDoErro, mensagemLimite, mensagemSemConexao } from './apiError'

describe('lerProblemDetail', () => {
  it('keeps only the known fields with the right types', () => {
    expect(
      lerProblemDetail({ title: 'Requisição inválida', detail: 'Campos inválidos', status: 400, errors: { username: 'inválido', x: 1 } }),
    ).toEqual({ title: 'Requisição inválida', detail: 'Campos inválidos', status: 400, errors: { username: 'inválido' } })
  })

  it('returns an empty problem for a body that is not an object', () => {
    expect(lerProblemDetail('erro')).toEqual({})
    expect(lerProblemDetail(undefined)).toEqual({})
  })
})

describe('mensagemDoErro', () => {
  it('asks to wait on 429', () => {
    expect(mensagemDoErro(new ApiError(429, { detail: 'Limite' }))).toBe(mensagemLimite)
  })

  it('uses the detail of the API', () => {
    expect(mensagemDoErro(new ApiError(409, { detail: '@usuário já está em uso' }))).toBe('@usuário já está em uso')
  })

  it('hides server errors and explains network failures', () => {
    expect(mensagemDoErro(new ApiError(500, { detail: 'stack' }))).toBe('Algo deu errado. Tente de novo.')
    expect(mensagemDoErro(new TypeError('Failed to fetch'))).toBe(mensagemSemConexao)
  })
})

describe('errosDosCampos', () => {
  it('returns the field errors of an API error', () => {
    expect(errosDosCampos(new ApiError(400, { errors: { displayName: 'obrigatório' } }))).toEqual({ displayName: 'obrigatório' })
    expect(errosDosCampos(new Error('x'))).toEqual({})
  })
})
