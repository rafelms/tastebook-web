import { cleanup, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, limparApi } from '@/test/apiMock'
import { naoEncontrado, perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa, supabase } from '@/test/supabaseMock'
import { guardarDestino } from './destino'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

async function irAoGoogle() {
  supabase.auth.signInWithOAuth.mockClear()
  await userEvent.click(await screen.findByRole('button', { name: 'Continuar com Google' }))
  await waitFor(() => expect(supabase.auth.signInWithOAuth).toHaveBeenCalled())
  cleanup()
}

function voltarDoGoogleLogado() {
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
  return renderRota('/entrar')
}

describe('EntrarComGoogle', () => {
  afterEach(() => vi.restoreAllMocks())

  beforeEach(() => {
    limparApi()
    prepararSessao(null)
    sessionStorage.clear()
  })

  it('starts the Google sign in returning to the login page', async () => {
    const user = userEvent.setup()
    renderRota('/entrar')

    await user.click(await screen.findByRole('button', { name: 'Continuar com Google' }))

    await waitFor(() =>
      expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/entrar` },
      }),
    )
    expect(screen.getByRole('button', { name: 'Abrindo o Google…' })).toBeDisabled()
  })

  it('explains when the person cancels on Google', async () => {
    renderRota('/entrar?error=access_denied&error_description=cancelado')

    expect(await screen.findByRole('alert')).toHaveTextContent('O login com o Google foi cancelado')
  })

  it('shows a generic message for other errors on the way back', async () => {
    renderRota('/entrar?error=server_error')

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível entrar com o Google')
  })

  it.each(['access_denied', 'server_error'])('keeps the requested page when the person tries again after %s', async (erro) => {
    renderRota('/ranking')
    await irAoGoogle()
    renderRota(`/entrar?error=${erro}`)
    await irAoGoogle()

    const { router } = voltarDoGoogleLogado()

    await waitFor(() => expect(router.state.location.pathname).toBe('/ranking'))
  })

  it('prefers a page requested after the failed attempt', async () => {
    renderRota('/ranking')
    await irAoGoogle()
    const { router: depoisDoErro } = renderRota('/entrar?error=access_denied')
    await screen.findByRole('alert')
    await depoisDoErro.navigate('/mapa')
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    await irAoGoogle()

    const { router } = voltarDoGoogleLogado()

    await waitFor(() => expect(router.state.location.pathname).toBe('/mapa'))
  })

  it('does not inherit an old page when Google is used from a plain sign in page', async () => {
    guardarDestino('/ranking')
    renderRota('/entrar')
    await irAoGoogle()

    const { router } = voltarDoGoogleLogado()

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('does not inherit an old page when signing in by e-mail from a plain sign in page', async () => {
    const user = userEvent.setup()
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
    guardarDestino('/ranking')
    const { router } = renderRota('/entrar')

    await user.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'segredo123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('says there is no connection instead of leaving for Google', async () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    supabase.auth.signInWithOAuth.mockClear()
    renderRota('/entrar')

    await userEvent.click(await screen.findByRole('button', { name: 'Continuar com Google' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Confira sua conexão')
    expect(supabase.auth.signInWithOAuth).not.toHaveBeenCalled()
  })
})

const falhaNoRetorno = 'Não foi possível entrar com o Google. Tente de novo.'
const avisoDeBloqueio = 'O navegador está bloqueando o armazenamento deste site'

function bloquear(...armazenamentos: ('sessionStorage' | 'localStorage')[]) {
  armazenamentos.forEach((nome) =>
    vi.spyOn(window, nome, 'get').mockImplementation(() => {
      throw new DOMException('bloqueado', 'SecurityError')
    }),
  )
}

async function entrarPorEmail() {
  await userEvent.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
  await userEvent.type(screen.getByLabelText('Senha'), 'segredo123')
  await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
}

describe('return from Google without a session', () => {
  beforeEach(() => {
    limparApi()
    prepararSessao(null)
    sessionStorage.clear()
  })

  it('asks to try again and keeps the requested page', async () => {
    renderRota('/ranking')
    await irAoGoogle()
    renderRota('/entrar?code=abc')
    expect(await screen.findByRole('alert')).toHaveTextContent(falhaNoRetorno)
    await irAoGoogle()

    const { router } = voltarDoGoogleLogado()

    await waitFor(() => expect(router.state.location.pathname).toBe('/ranking'))
  })

  it('shows no warning while a valid code is being confirmed', async () => {
    guardarDestino('/ranking')
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
    let confirmar = () => {}
    supabase.auth.getSession.mockImplementationOnce(
      () => new Promise((resolver) => (confirmar = () => resolver({ data: { session: sessaoFalsa }, error: null }))),
    )
    const { router } = renderRota('/entrar?code=abc')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    confirmar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/ranking'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('blocked storage', () => {
  beforeEach(() => {
    limparApi()
    prepararSessao(null)
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
  })

  afterEach(() => vi.restoreAllMocks())

  it.each([
    { bloqueados: ['sessionStorage'] as const },
    { bloqueados: ['sessionStorage', 'localStorage'] as const },
  ])('signs in by e-mail and goes home without $bloqueados', async ({ bloqueados }) => {
    bloquear(...bloqueados)
    const { router } = renderRota('/entrar')

    await entrarPorEmail()

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('keeps the page from the route state', async () => {
    bloquear('sessionStorage')
    const { router } = renderRota('/ranking')

    await entrarPorEmail()

    await waitFor(() => expect(router.state.location.pathname).toBe('/ranking'))
  })

  it('sends a person without profile to /cadastro', async () => {
    bloquear('sessionStorage')
    aoChamar('GET', '/api/me', naoEncontrado)
    const { router } = renderRota('/entrar')

    await entrarPorEmail()

    await waitFor(() => expect(router.state.location.pathname).toBe('/cadastro'))
  })

  it('still goes to Google without sessionStorage', async () => {
    bloquear('sessionStorage')
    renderRota('/entrar')

    await userEvent.click(await screen.findByRole('button', { name: 'Continuar com Google' }))

    await waitFor(() => expect(supabase.auth.signInWithOAuth).toHaveBeenCalled())
  })

  it('warns instead of leaving for Google without localStorage', async () => {
    bloquear('sessionStorage', 'localStorage')
    renderRota('/entrar')

    await userEvent.click(await screen.findByRole('button', { name: 'Continuar com Google' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(avisoDeBloqueio)
    expect(supabase.auth.signInWithOAuth).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Continuar com Google' })).toBeEnabled()
  })
})

