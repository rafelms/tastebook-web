import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, aoChamar, limparApi, type Chamada } from '@/test/apiMock'
import { perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const visita = (id: string, autor = 'Bia Lopes') => ({
  id,
  author: { username: 'bia', displayName: autor, avatarColor: 1 },
  restaurant: { id: 'r1', name: `Cantina ${id}`, neighborhood: 'Pinheiros' },
  stars: 5,
  comment: `Comentário ${id}`,
  dishes: [{ id: 'p1', name: 'Tagliatelle', score: 95 }],
  createdAt: new Date().toISOString(),
})

const pagina = (items: unknown[], nextCursor: string | null = null) => ({ status: 200, body: { items, nextCursor } })
const emDuasPaginas = (segunda: { status: number; body?: unknown }) => (chamada: Chamada) =>
  chamada.params?.query?.cursor ? segunda : pagina([visita('v1')], 'abc')
const pedidos = () => api.GET.mock.calls.filter(([caminho]) => caminho === '/api/feed')
const artigo = (id: string) => screen.queryByRole('article', { name: new RegExp(`Cantina ${id}`) })
const achar = (id: string) => screen.findByRole('article', { name: new RegExp(`Cantina ${id}`) })

let verFim: (() => void)[] = []

function simularObservador() {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      private readonly aoVer: (entradas: { isIntersecting: boolean }[]) => void
      constructor(aoVer: (entradas: { isIntersecting: boolean }[]) => void) {
        this.aoVer = aoVer
      }
      observe() {
        verFim.push(() => this.aoVer([{ isIntersecting: true }]))
      }
      disconnect() {}
    },
  )
}

async function chegarAoFim() {
  const ultimo = verFim.at(-1)
  await act(async () => {
    ultimo?.()
    await Promise.resolve()
  })
}

beforeEach(() => {
  limparApi()
  api.GET.mockClear()
  verFim = []
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('feed', () => {
  it('shows each visit with links to the restaurant and the person', async () => {
    aoChamar('GET', '/api/feed', pagina([visita('v1')]))
    renderRota('/')

    const cartao = within(await screen.findByRole('article', { name: 'Bia Lopes Cantina v1 · Pinheiros' }))
    expect(cartao.getByRole('link', { name: 'Bia Lopes' })).toHaveAttribute('href', '/u/bia')
    expect(cartao.getByRole('link', { name: 'Cantina v1 · Pinheiros' })).toHaveAttribute('href', '/r/r1')
    expect(cartao.getByText('Comentário v1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mostrar mais' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Curtir|Quero ir/ })).not.toBeInTheDocument()
    expect(pedidos()[0]?.[1]).toEqual({ params: { query: { cursor: undefined, size: 20 } } })
  })

  it('invites to register a visit when empty', async () => {
    renderRota('/')

    expect(await screen.findByText('Nada por aqui ainda.')).toBeInTheDocument()
    expect(screen.getAllByRole('link', { name: 'Registrar visita' })).toHaveLength(2)
  })

  it('brings the next page by the button and ends', async () => {
    aoChamar('GET', '/api/feed', emDuasPaginas(pagina([visita('v2')])))
    renderRota('/')

    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))

    expect(await achar('v2')).toBeInTheDocument()
    expect(artigo('v1')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mostrar mais' })).not.toBeInTheDocument()
  })

  it('brings the next page by itself when the end gets close', async () => {
    simularObservador()
    aoChamar('GET', '/api/feed', emDuasPaginas(pagina([visita('v2')])))
    renderRota('/')
    await achar('v1')

    await chegarAoFim()

    expect(await achar('v2')).toBeInTheDocument()
    expect(pedidos()).toHaveLength(2)
  })

  it('does not load by itself while the button has the focus', async () => {
    simularObservador()
    aoChamar('GET', '/api/feed', emDuasPaginas(pagina([visita('v2')])))
    renderRota('/')
    const botao = await screen.findByRole('button', { name: 'Mostrar mais' })
    act(() => botao.focus())

    await chegarAoFim()

    expect(pedidos()).toHaveLength(1)
  })

  it('keeps what was loaded when the next page fails, without asking again alone', async () => {
    simularObservador()
    aoChamar('GET', '/api/feed', emDuasPaginas({ status: 503, body: {} }))
    renderRota('/')
    await achar('v1')

    await chegarAoFim()

    expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado')
    await chegarAoFim()
    expect(pedidos()).toHaveLength(2)
    expect(artigo('v1')).toBeInTheDocument()

    aoChamar('GET', '/api/feed', emDuasPaginas(pagina([visita('v2')])))
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    expect(await achar('v2')).toBeInTheDocument()
  })

  it('does not loop by itself when the cursor is refused', async () => {
    simularObservador()
    aoChamar('GET', '/api/feed', emDuasPaginas({ status: 400, body: {} }))
    renderRota('/')
    await achar('v1')

    await chegarAoFim()
    await waitFor(() => expect(pedidos()).toHaveLength(3))
    await achar('v1')
    await chegarAoFim()

    expect(pedidos()).toHaveLength(3)
    expect(screen.getByRole('button', { name: 'Mostrar mais' })).toBeInTheDocument()
  })

  it('offers to try again when the first page fails', async () => {
    aoChamar('GET', '/api/feed', { status: 503, body: {} })
    renderRota('/')
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado')

    aoChamar('GET', '/api/feed', pagina([visita('v1')]))
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await achar('v1')).toBeInTheDocument()
  })

  it.each([
    ['the first page', { status: 429, body: { detail: 'Calma: 120 por minuto.' } }],
    ['the next page', emDuasPaginas({ status: 429, body: { detail: 'Calma: 120 por minuto.' } })],
  ])('shows the message of the API on the limit of %s', async (_nome, resposta) => {
    aoChamar('GET', '/api/feed', resposta)
    renderRota('/')
    const botao = screen.queryByRole('button', { name: 'Mostrar mais' })
    if (!botao && typeof resposta === 'function') {
      await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))
    }

    expect(await screen.findByRole('alert')).toHaveTextContent('Calma: 120 por minuto.')
  })

  it('starts over with the new visit on top after publishing', async () => {
    aoChamar('GET', '/api/feed', pagina([visita('v1')]))
    aoChamar('GET', '/api/restaurants/{id}', { status: 200, body: { id: 'r1', name: 'Cantina v1', cuisine: { name: 'Italiana' } } })
    aoChamar('GET', '/api/restaurants/{id}/dishes', { status: 200, body: { items: [], totalItems: 0 } })
    aoChamar('GET', '/api/restaurants/{id}/visits', pagina([]))
    aoChamar('POST', '/api/visits', { status: 201, body: { id: 'v2' } })
    const { router } = renderRota('/')
    await achar('v1')

    await act(() => router.navigate('/nova-visita', { state: { restaurante: { id: 'r1', nome: 'Cantina v1' } } }))
    await screen.findByRole('button', { name: 'Trocar' })
    aoChamar('GET', '/api/feed', pagina([visita('v2'), visita('v1')]))
    await userEvent.click(screen.getByRole('button', { name: 'Publicar visita' }))
    await screen.findByText('Visita publicada!')
    await act(() => router.navigate(-1))

    await achar('v2')
    expect(screen.getAllByRole('article')[0]).toHaveAccessibleName(/Cantina v2/)
  })

  it.each([
    ['going back keeps the items', -1, 1],
    ['a new visit to the home, later, starts over', '/', 2],
  ] as const)('%s', async (_nome, destino, total) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    aoChamar('GET', '/api/feed', pagina([visita('v1')]))
    const { router } = renderRota('/')
    await achar('v1')
    await act(() => router.navigate('/ranking'))
    vi.setSystemTime(Date.now() + 40_000)

    await act(() => (typeof destino === 'number' ? router.navigate(destino) : router.navigate(destino)))

    await achar('v1')
    expect(pedidos()).toHaveLength(total)
  })
})
