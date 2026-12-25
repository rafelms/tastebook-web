import { fireEvent, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, limparApi } from '@/test/apiMock'
import { naoEncontrado, perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

describe('routes', () => {
  beforeEach(() => {
    limparApi()
    prepararSessao(sessaoFalsa)
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
  })

  it('shows the home page at / for a person with a profile', async () => {
    renderRota('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'O que vamos provar hoje?' })).toBeInTheDocument()
  })

  it('marks the current page in the main navigation', async () => {
    renderRota('/ranking')
    expect(await screen.findByRole('heading', { level: 1, name: 'Ranking' })).toBeInTheDocument()
    const atuais = screen.getAllByRole('link', { current: 'page' })
    expect(atuais.length).toBeGreaterThan(0)
    atuais.forEach((link) => expect(link).toHaveAttribute('href', '/ranking'))
  })

  it('links Perfil in the navigation to /perfil', async () => {
    renderRota('/')
    const navegacoes = await screen.findAllByRole('navigation', { name: 'Principal' })
    navegacoes.forEach((nav) => expect(within(nav).getByRole('link', { name: 'Perfil' })).toHaveAttribute('href', '/perfil'))
  })

  it('shows the not found page for unknown paths', () => {
    renderRota('/nao-existe')
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar para o início' })).toHaveAttribute('href', '/')
  })

  it('sends a person without session to /entrar', async () => {
    prepararSessao(null)
    const { router } = renderRota('/')
    expect(await screen.findByRole('heading', { level: 1, name: 'Bom te ver de novo' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/entrar')
  })

  it('returns to the intended page after signing in', async () => {
    prepararSessao(null)
    const user = userEvent.setup()
    const { router } = renderRota('/u/bruno')
    aoChamar('GET', '/api/profiles/{username}', { status: 200, body: { username: 'bruno', displayName: 'Bruno Costa' } })

    await user.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
    await user.type(screen.getByLabelText('Senha'), 'segredo123')
    await user.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Bruno Costa' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/u/bruno')
  })

  it('sends a person without profile to /cadastro', async () => {
    aoChamar('GET', '/api/me', naoEncontrado)
    const { router } = renderRota('/perfil')
    expect(await screen.findByRole('heading', { level: 1, name: 'Complete seu perfil' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/cadastro')
  })

  it('takes a logged in person away from /entrar', async () => {
    const { router } = renderRota('/entrar')
    expect(await screen.findByRole('heading', { level: 1, name: 'O que vamos provar hoje?' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')
  })

  it('takes a person who already has a profile away from /cadastro', async () => {
    const { router } = renderRota('/cadastro')
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Silva' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/perfil')
  })

  it('offers to try again when the profile cannot be loaded', async () => {
    aoChamar('GET', '/api/me', { status: 503, body: { detail: 'Fora do ar' } })
    renderRota('/')
    expect(await screen.findByRole('heading', { name: 'Não deu para abrir seu perfil' }, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent('Algo deu errado. Tente de novo.')

    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'O que vamos provar hoje?' })).toBeInTheDocument()
  })

  it('moves the focus to the content with the skip link, without navigating', async () => {
    const { router } = renderRota('/ranking')
    await screen.findByRole('heading', { level: 1, name: 'Ranking' })
    const antes = router.state.location.key

    const seguiuOLink = fireEvent.click(screen.getByRole('link', { name: 'Pular para o conteúdo' }))

    expect(seguiuOLink).toBe(false)
    expect(screen.getByRole('main')).toHaveFocus()
    expect(router.state.location.key).toBe(antes)
  })
})
