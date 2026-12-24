import { notifyManager } from '@tanstack/react-query'
import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, aoChamar, limparApi } from '@/test/apiMock'
import { naoEncontrado, perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa, supabase } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const aviso = 'Estamos acordando a cozinha. Pode levar um minutinho.'
const caminhos = () => api.GET.mock.calls.map(([caminho]) => caminho)
const ok = (body: unknown) => ({ status: 200, body })
const falha = { status: 503, body: {} }
const passar = (tempo: number) => act(() => vi.advanceTimersByTimeAsync(tempo))
const spinner = () => document.querySelector('[data-slot="spinner"]')
const logo = () => screen.queryAllByRole('link', { name: 'Tastebook, início' })

function segurar(caminho: string) {
  let soltar: (resposta: { status: number; body: unknown }) => void = () => {}
  aoChamar('GET', caminho, () => new Promise((resolver) => (soltar = resolver)))
  return (resposta: { status: number; body: unknown }) => act(async () => soltar(resposta))
}

beforeEach(() => {
  notifyManager.setScheduler(queueMicrotask)
  limparApi()
  api.GET.mockClear()
  window.localStorage.setItem('sb-127-auth-token', '{}')
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', ok(perfilDaAna))
  aoChamar('GET', '/api/restaurants', ok({ items: [], page: 0, totalItems: 0, totalPages: 0 }))
})

afterEach(() => {
  notifyManager.setScheduler((avisar) => setTimeout(avisar, 0))
  window.localStorage.clear()
  vi.useRealTimers()
})

describe('while login and profile are checked', () => {
  it.each([
    ['/', 'Carregando o feed…'],
    ['/perfil', 'Carregando perfil…'],
    ['/u/bia', 'Carregando perfil…'],
    ['/r/r1', 'Carregando restaurante…'],
    ['/buscar?q=can', 'Buscando restaurantes…'],
    ['/nova-visita', 'Carregando…'],
    ['/equipe/restaurantes', 'Carregando…'],
  ])('shows the navigation and the shape of %s, asking only for the profile', async (rota, texto) => {
    segurar('/api/me')

    renderRota(rota)

    expect(await screen.findByText(texto)).toBeInTheDocument()
    expect(screen.getAllByRole('navigation', { name: 'Principal' }).length).toBeGreaterThan(0)
    await waitFor(() => expect(caminhos()).toEqual(['/api/me']))
  })

  it('keeps the same shell and the same skeleton when the check ends', async () => {
    const soltar = segurar('/api/me')
    segurar('/api/feed')
    renderRota('/')
    const esqueleto = (await screen.findByText('Carregando o feed…')).parentElement
    const conteudo = screen.getByRole('main')
    await waitFor(() => expect(caminhos()).toContain('/api/me'))

    await soltar(ok(perfilDaAna))

    await waitFor(() => expect(caminhos()).toContain('/api/feed'))
    expect(screen.getByRole('main')).toBe(conteudo)
    expect(screen.getByText('Carregando o feed…').parentElement).toBe(esqueleto)
  })

  it('changes the skeleton when the person uses the menu', async () => {
    segurar('/api/me')
    renderRota('/')
    await screen.findByText('Carregando o feed…')

    await userEvent.click(screen.getAllByRole('link', { name: 'Perfil' })[0]!)

    expect(await screen.findByText('Carregando perfil…')).toBeInTheDocument()
    expect(screen.queryByText('Carregando o feed…')).not.toBeInTheDocument()
    expect(caminhos()).toEqual(['/api/me'])
  })

  it('does not build the new visit form before the check ends', async () => {
    const soltar = segurar('/api/me')
    renderRota('/nova-visita')
    await screen.findByText('Carregando…')
    await waitFor(() => expect(caminhos()).toContain('/api/me'))
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()

    await soltar(ok(perfilDaAna))

    expect(await screen.findByRole('searchbox', { name: 'Busque pelo nome ou bairro' })).toBeInTheDocument()
  })

  it.each(['/', '/perfil', '/r/r1', '/nova-visita', '/cadastro'])('never shows the app to a visitor on %s', async (rota) => {
    window.localStorage.clear()
    prepararSessao(null)
    let responder: () => void = () => {}
    supabase.auth.getSession.mockImplementationOnce(
      () => new Promise((resolver) => (responder = () => resolver({ data: { session: null }, error: null }))),
    )

    renderRota(rota)
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    expect(logo()).toHaveLength(0)
    await act(async () => responder())

    expect(await screen.findByRole('button', { name: 'Entrar' })).toBeInTheDocument()
    expect(caminhos()).toEqual([])
  })

  it('sends a person without profile to the registration without asking for anything else', async () => {
    aoChamar('GET', '/api/me', naoEncontrado)

    const { router } = renderRota('/r/r1')

    await waitFor(() => expect(router.state.location.pathname).toBe('/cadastro'))
    expect(router.state.location.state).toEqual({ from: '/r/r1' })
    expect(caminhos()).toEqual(['/api/me'])
  })

  it('keeps the error screen while trying again, and moves the focus to the content when it works', async () => {
    aoChamar('GET', '/api/me', falha)
    renderRota('/')
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' }, { timeout: 3000 })
    const soltar = segurar('/api/me')

    await userEvent.click(botao)

    expect(botao).toHaveAccessibleName('Tentando de novo…')
    expect(botao).toHaveFocus()
    await soltar(ok(perfilDaAna))
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
  })
})

describe('spinner', () => {
  it('only appears after 300 ms', async () => {
    vi.useFakeTimers()
    segurar('/api/me')
    renderRota('/nova-visita')
    await passar(0)
    expect(spinner()).toHaveClass('invisible')

    await passar(299)
    expect(spinner()).toHaveClass('invisible')

    await passar(1)
    expect(spinner()).not.toHaveClass('invisible')
    expect(screen.getByText('Carregando…')).not.toHaveClass('opacity-0')
  })
})

describe('long wait', () => {
  it('warns once after 5 seconds, counting from the check to the screen', async () => {
    vi.useFakeTimers()
    const soltarPerfil = segurar('/api/me')
    const soltarFeed = segurar('/api/feed')
    renderRota('/')
    await passar(3000)
    await soltarPerfil(ok(perfilDaAna))
    await passar(1999)
    expect(screen.queryByText(aviso)).not.toBeInTheDocument()

    await passar(1)
    expect(screen.getAllByText(aviso)).toHaveLength(1)

    await soltarFeed(ok({ items: [] }))
    await passar(0)
    expect(screen.queryByText(aviso)).not.toBeInTheDocument()
  })

  it('leaves when the answer is an error', async () => {
    vi.useFakeTimers()
    const soltar = segurar('/api/feed')
    renderRota('/')
    await passar(5000)
    expect(screen.getByText(aviso)).toBeInTheDocument()

    await soltar(falha)
    await passar(0)

    expect(screen.queryByText(aviso)).not.toBeInTheDocument()
  })

  it('starts again on another screen after the check', async () => {
    vi.useFakeTimers()
    segurar('/api/feed')
    segurar('/api/profiles/{username}')
    const { router } = renderRota('/')
    await passar(4000)

    await act(() => router.navigate('/u/bia'))
    await passar(4999)
    expect(screen.queryByText(aviso)).not.toBeInTheDocument()

    await passar(1)
    expect(screen.getByText(aviso)).toBeInTheDocument()
  })

  it('appears while trying again takes long', async () => {
    vi.useFakeTimers()
    aoChamar('GET', '/api/feed', falha)
    renderRota('/')
    await passar(10_000)
    expect(screen.queryByText(aviso)).not.toBeInTheDocument()
    segurar('/api/feed')

    await act(async () => screen.getByRole('button', { name: 'Tentar de novo' }).click())
    await passar(5000)

    expect(screen.getByText(aviso)).toBeInTheDocument()
  })

  it('does not appear for an update in the background', async () => {
    vi.useFakeTimers()
    const { queryClient } = renderRota('/')
    await passar(100)
    segurar('/api/feed')

    await act(async () => void queryClient.refetchQueries({ queryKey: ['feed'] }))
    await passar(6000)

    expect(screen.queryByText(aviso)).not.toBeInTheDocument()
  })
})

describe('screen not found after trying again', () => {
  it.each([
    ['/r/r1', '/api/restaurants/{id}', 'Restaurante não encontrado'],
    ['/u/bia', '/api/profiles/{username}', 'Perfil não encontrado'],
  ])('puts the focus on the title of %s', async (rota, caminho, titulo) => {
    aoChamar('GET', caminho, falha)
    renderRota(rota)
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' }, { timeout: 3000 })
    aoChamar('GET', caminho, { status: 404, body: {} })

    await userEvent.click(botao)

    await waitFor(() => expect(screen.getByRole('heading', { level: 1, name: titulo })).toHaveFocus())
  })

  it('puts the focus on the title of the profile that loads', async () => {
    aoChamar('GET', '/api/profiles/{username}', falha)
    renderRota('/u/bia')
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' }, { timeout: 3000 })
    const soltar = segurar('/api/profiles/{username}')

    await userEvent.click(botao)
    expect(botao).toHaveAccessibleName('Tentando de novo…')
    expect(botao).toHaveFocus()

    await soltar(ok({ username: 'bia', displayName: 'Bia Lopes' }))
    await waitFor(() => expect(screen.getByRole('main')).toHaveFocus())
  })
})

describe('a new failure', () => {
  it('is written again in the alert, so that it is announced', async () => {
    aoChamar('GET', '/api/feed', falha)
    renderRota('/')
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' })
    const texto = screen.getByRole('alert').querySelector('p')

    await userEvent.click(botao)
    await waitFor(() => expect(screen.getByRole('alert').querySelector('p')).not.toBe(texto))

    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBe(botao)
  })
})

describe('a second failure is written again in the alert', () => {
  const texto = () => screen.getByRole('alert').querySelector('[data-slot="mensagem"]')

  it.each([
    ['of the profile check', '/', '/api/me'],
    ['of another profile', '/u/bia', '/api/profiles/{username}'],
  ])('%s', async (_nome, rota, caminho) => {
    aoChamar('GET', caminho, falha)
    renderRota(rota)
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' }, { timeout: 3000 })
    const antes = texto()
    expect(antes).not.toBeNull()

    await userEvent.click(botao)

    await waitFor(() => expect(texto()).not.toBe(antes), { timeout: 3000 })
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBe(botao)
  })

  it('of the next page', async () => {
    aoChamar('GET', '/api/feed', (chamada) =>
      chamada.params?.query?.cursor
        ? falha
        : ok({ items: [{ id: 'v1', author: { username: 'bia' }, restaurant: { id: 'r1', name: 'Cantina' }, stars: 5 }], nextCursor: 'abc' }),
    )
    renderRota('/')
    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' })
    const antes = texto()
    expect(antes).not.toBeNull()

    await userEvent.click(botao)

    await waitFor(() => expect(texto()).not.toBe(antes))
    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBe(botao)
  })
})

describe('focus after "Tentar de novo"', () => {
  it.each([
    ['the profile arrives', ok({ username: 'bia', displayName: 'Bia Lopes' }), 'Bia Lopes'],
    ['the profile does not exist', naoEncontrado, 'Perfil não encontrado'],
  ])('stays in the menu the person went to when %s', async (_nome, resposta, titulo) => {
    aoChamar('GET', '/api/profiles/{username}', falha)
    renderRota('/u/bia')
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' }, { timeout: 3000 })
    const soltar = segurar('/api/profiles/{username}')
    await userEvent.click(botao)
    const inicio = screen.getAllByRole('link', { name: 'Início' })[0]!
    act(() => inicio.focus())

    await soltar(resposta)

    expect(await screen.findByRole('heading', { level: 1, name: titulo })).toBeInTheDocument()
    expect(inicio).toHaveFocus()
  })
})

describe('the wait that starts on /entrar', () => {
  it('keeps counting when it goes on to the home', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: false })
    let entrar: () => void = () => {}
    supabase.auth.getSession.mockImplementationOnce(
      () => new Promise((resolver) => (entrar = () => resolver({ data: { session: sessaoFalsa }, error: null }))),
    )
    segurar('/api/me')
    const { router } = renderRota('/entrar')
    await passar(3000)

    await act(async () => entrar())
    await passar(1900)
    expect(router.state.location.pathname).toBe('/')
    expect(screen.queryByText(aviso)).not.toBeInTheDocument()
    await passar(200)

    expect(screen.getByText(aviso)).toBeInTheDocument()
  })
})
