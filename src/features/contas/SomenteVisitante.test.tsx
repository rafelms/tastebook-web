import { configure, screen, waitFor } from '@testing-library/react'
import { flushSync } from 'react-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, limparApi } from '@/test/apiMock'
import { naoEncontrado, perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { mudarSessao, prepararSessao, sessaoFalsa } from '@/test/supabaseMock'
import { guardarDestino } from './destino'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

describe('SomenteVisitante after logging in with Google', () => {
  beforeEach(() => {
    limparApi()
    prepararSessao(sessaoFalsa)
    sessionStorage.clear()
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
  })

  afterEach(() => {
    configure({ reactStrictMode: false })
    vi.restoreAllMocks()
  })

  it('returns to the saved page in StrictMode', async () => {
    configure({ reactStrictMode: true })
    guardarDestino('/ranking')
    const { router } = renderRota('/entrar')

    await waitFor(() => expect(router.state.location.pathname).toBe('/ranking'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Ranking' })).toBeInTheDocument()
  })

  it('keeps the saved page when the session is announced again during the redirect', async () => {
    const apagar = Storage.prototype.removeItem
    vi.spyOn(Storage.prototype, 'removeItem').mockImplementationOnce(function (this: Storage, chave) {
      apagar.call(this, chave)
      queueMicrotask(() => flushSync(() => mudarSessao(sessaoFalsa)))
    })
    guardarDestino('/ranking')
    const { router } = renderRota('/entrar')

    expect(await screen.findByRole('heading', { level: 1, name: 'Ranking' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/ranking')
  })

  it('forgets the saved page after using it', async () => {
    guardarDestino('/ranking')
    const primeiro = renderRota('/entrar')
    await waitFor(() => expect(primeiro.router.state.location.pathname).toBe('/ranking'))
    expect(sessionStorage).toHaveLength(0)

    const segundo = renderRota('/entrar')
    await waitFor(() => expect(segundo.router.state.location.pathname).toBe('/'))
  })

  it('prefers the page from the route state and forgets the saved one', async () => {
    prepararSessao(null)
    guardarDestino('/ranking')
    const { router } = renderRota('/mapa')
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))

    mudarSessao(sessaoFalsa)

    await waitFor(() => expect(router.state.location.pathname).toBe('/mapa'))
    expect(sessionStorage).toHaveLength(0)
  })

  it('goes home when the saved page is external', async () => {
    guardarDestino('https://exemplo.com')
    const { router } = renderRota('/entrar')

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('sends a person without profile to /cadastro', async () => {
    aoChamar('GET', '/api/me', naoEncontrado)
    guardarDestino('/ranking')
    const { router } = renderRota('/entrar')

    await waitFor(() => expect(router.state.location.pathname).toBe('/cadastro'))
    expect(router.state.location.state).toEqual({ from: '/ranking' })
  })
})
