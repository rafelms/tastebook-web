import { AuthApiError } from '@supabase/supabase-js'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { limparApi } from '@/test/apiMock'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, supabase } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

async function abrirEntrar() {
  renderRota('/entrar')
  await screen.findByRole('heading', { level: 1, name: 'Bom te ver de novo' })
}

describe('EntrarForm', () => {
  beforeEach(() => {
    limparApi()
    prepararSessao(null)
  })

  it('shows field errors under the fields and focuses the first one', async () => {
    const user = userEvent.setup()
    await abrirEntrar()

    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    const email = screen.getByLabelText('E-mail')
    expect(email).toHaveFocus()
    expect(email).toHaveAttribute('aria-invalid', 'true')
    expect(email).toHaveAccessibleDescription('Digite seu e-mail.')
    expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription('Digite sua senha.')
    expect(supabase.auth.signInWithPassword).not.toHaveBeenCalled()
  })

  it('validates the email format after leaving the field', async () => {
    const user = userEvent.setup()
    await abrirEntrar()

    await user.type(screen.getByLabelText('E-mail'), 'ana@')
    await user.tab()

    expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('Digite um e-mail válido, como nome@exemplo.com.')
  })

  it('explains a sign in error from Supabase', async () => {
    supabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: {},
      error: new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'),
    })
    const user = userEvent.setup()
    await abrirEntrar()

    await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'errada')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
    expect(supabase.auth.signInWithPassword).toHaveBeenCalledWith({ email: 'ana@exemplo.com', password: 'errada' })
  })

  it('asks to wait when Supabase limits the attempts', async () => {
    supabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: {},
      error: new AuthApiError('Too many requests', 429, 'over_request_rate_limit'),
    })
    const user = userEvent.setup()
    await abrirEntrar()

    await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'segredo123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Espere um pouco e tente de novo.')
  })

  it('requires a longer password to create an account', async () => {
    const user = userEvent.setup()
    await abrirEntrar()

    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Crie sua conta' })).toHaveFocus())

    await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), '1234')
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(screen.getByLabelText('Senha')).toHaveAccessibleDescription(
      'Pelo menos 8 caracteres. A senha precisa ter pelo menos 8 caracteres.',
    )
    expect(supabase.auth.signUp).not.toHaveBeenCalled()
  })

  it('tells the person to check the inbox after creating the account', async () => {
    const user = userEvent.setup()
    await abrirEntrar()

    await user.click(screen.getByRole('button', { name: 'Criar conta' }))
    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: 'Crie sua conta' })).toHaveFocus())
    await user.type(screen.getByLabelText('E-mail'), ' ana@exemplo.com ')
    await user.type(screen.getByLabelText('Senha'), 'segredo123')
    await user.click(screen.getByRole('button', { name: 'Criar conta' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Confira seu e-mail' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Enviamos um link de confirmação para ana@exemplo.com')
    expect(supabase.auth.signUp).toHaveBeenCalledWith({
      email: 'ana@exemplo.com',
      password: 'segredo123',
      options: { emailRedirectTo: window.location.origin },
    })

    await user.click(screen.getByRole('button', { name: 'Voltar para entrar' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Bom te ver de novo' })).toBeInTheDocument()
  })

  it('shows and hides the password', async () => {
    const user = userEvent.setup()
    await abrirEntrar()

    const alternar = screen.getByRole('button', { name: 'Mostrar senha' })
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'password')
    await user.click(alternar)
    expect(alternar).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByLabelText('Senha')).toHaveAttribute('type', 'text')
  })
})

describe('only the last attempt', () => {
  const semRede = () => new TypeError('Failed to fetch')

  beforeEach(() => {
    limparApi()
    prepararSessao(null)
  })

  afterEach(() => vi.restoreAllMocks())

  async function entrarPorEmail() {
    supabase.auth.signInWithPassword.mockResolvedValueOnce({
      data: {},
      error: new AuthApiError('Invalid login credentials', 400, 'invalid_credentials'),
    })
    await userEvent.type(screen.getByLabelText('E-mail'), 'ana@exemplo.com')
    await userEvent.type(screen.getByLabelText('Senha'), 'errada')
    await userEvent.click(screen.getByRole('button', { name: 'Entrar' }))
    await screen.findByText(/E-mail ou senha incorretos/)
  }

  async function entrarPeloGoogle() {
    supabase.auth.signInWithOAuth.mockRejectedValueOnce(semRede())
    await userEvent.click(screen.getByRole('button', { name: 'Continuar com Google' }))
    await screen.findByText(/Confira sua conexão/)
  }

  it('replaces the e-mail error with the Google one', async () => {
    await abrirEntrar()
    await entrarPorEmail()

    await entrarPeloGoogle()

    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })

  it('replaces the Google error with the e-mail one', async () => {
    await abrirEntrar()
    await entrarPeloGoogle()

    await entrarPorEmail()

    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })

  it('shows the notice of the return from Google until another attempt', async () => {
    renderRota('/entrar?error=access_denied')
    expect(await screen.findByRole('alert')).toHaveTextContent('foi cancelado')

    await entrarPorEmail()

    expect(screen.getAllByRole('alert')).toHaveLength(1)
  })
})
