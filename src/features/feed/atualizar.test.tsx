import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, aoChamar, limparApi, type Chamada } from '@/test/apiMock'
import { perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const visita = (id: string) => ({
  id,
  author: { username: 'bia', displayName: 'Bia Lopes' },
  restaurant: { id: 'r1', name: `Cantina ${id}` },
  stars: 5,
  dishes: [],
})
const pagina = (items: unknown[], nextCursor: string | null = null) => ({ status: 200, body: { items, nextCursor } })
const pedidos = () => api.GET.mock.calls.filter(([caminho]) => caminho === '/api/feed')
const artigo = (id: string) => screen.queryByRole('article', { name: new RegExp(`Cantina ${id}`) })
const inicio = () => screen.getAllByRole('link', { name: 'Início' })[0]!
const logo = () => screen.getAllByRole('link', { name: 'Tastebook, início' })[0]!

function segurar() {
  let soltar: (resposta: { status: number; body?: unknown }) => void = () => {}
  aoChamar('GET', '/api/feed', () => new Promise((resolver) => (soltar = resolver)))
  return (resposta: { status: number; body?: unknown }) => act(async () => soltar(resposta))
}

async function abrirComDuasPaginas() {
  aoChamar('GET', '/api/feed', (chamada: Chamada) =>
    chamada.params?.query?.cursor ? pagina([visita('v2')]) : pagina([visita('v1')], 'abc'),
  )
  const resultado = renderRota('/')
  await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))
  await screen.findByRole('article', { name: /Cantina v2/ })
  api.GET.mockClear()
  return resultado
}

function esconder(escondido: boolean) {
  Object.defineProperty(document, 'visibilityState', { configurable: true, value: escondido ? 'hidden' : 'visible' })
  act(() => void document.dispatchEvent(new Event('visibilitychange')))
}

function rolar(altura: number) {
  Object.defineProperty(window, 'scrollY', { configurable: true, value: altura })
}

beforeEach(() => {
  limparApi()
  api.GET.mockClear()
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
})

afterEach(() => {
  rolar(0)
  vi.restoreAllMocks()
})

describe('tapping "Início" on the home', () => {
  it.each([
    ['the menu', inicio],
    ['the logo', logo],
  ])('by %s asks once for the first page and keeps the visits until it comes', async (_nome, link) => {
    await abrirComDuasPaginas()
    const soltar = segurar()

    await userEvent.click(link())
    await userEvent.click(link())

    expect(pedidos()).toHaveLength(1)
    expect(pedidos()[0]![1]).toEqual({ params: { query: { cursor: undefined, size: 20 } } })
    expect(artigo('v1')).toBeInTheDocument()
    expect(artigo('v2')).toBeInTheDocument()
    expect(screen.getByText('Atualizando o feed…')).toBeInTheDocument()

    await soltar(pagina([visita('v0'), visita('v1')]))

    await waitFor(() => expect(artigo('v0')).toBeInTheDocument())
    expect(artigo('v2')).not.toBeInTheDocument()
    expect(screen.queryByText('Atualizando o feed…')).not.toBeInTheDocument()
    expect(pedidos()).toHaveLength(1)
  })

  it('keeps the visits and shows the error with "Tentar de novo" when it fails', async () => {
    await abrirComDuasPaginas()
    aoChamar('GET', '/api/feed', { status: 503, body: {} })

    await userEvent.click(inicio())

    const botao = await screen.findByRole('button', { name: 'Tentar de novo' })
    expect(artigo('v1')).toBeInTheDocument()
    expect(artigo('v2')).toBeInTheDocument()
    const soltar = segurar()
    await userEvent.click(botao)
    expect(botao).toHaveAccessibleName('Tentando de novo…')

    await soltar(pagina([visita('v0')]))

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
    expect(artigo('v0')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Da sua mesa para a galera' })).toHaveFocus()
  })

  it('does not swap the list of a person who scrolled past the title while it was asked', async () => {
    await abrirComDuasPaginas()
    const soltar = segurar()
    await userEvent.click(inicio())
    const titulo = screen.getByRole('heading', { level: 2, name: 'Da sua mesa para a galera' })
    vi.spyOn(titulo, 'getBoundingClientRect').mockReturnValue({ bottom: -200 } as DOMRect)

    await soltar(pagina([visita('v0')]))

    expect(artigo('v2')).toBeInTheDocument()
    expect(artigo('v0')).not.toBeInTheDocument()
  })

  it('does not ask again during the first load', async () => {
    segurar()
    renderRota('/')
    await screen.findByText('Carregando o feed…')

    await userEvent.click(inicio())

    expect(pedidos()).toHaveLength(1)
  })

  it('brings the new visit on "Tentar de novo" to a person who scrolled a little', async () => {
    await abrirComDuasPaginas()
    aoChamar('GET', '/api/feed', { status: 503, body: {} })
    await userEvent.click(inicio())
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' })
    rolar(100)
    aoChamar('GET', '/api/feed', pagina([visita('v0')]))

    await userEvent.click(botao)

    await waitFor(() => expect(artigo('v0')).toBeInTheDocument())
  })
})

describe('coming back to the app', () => {
  async function voltarDepoisDe(tempo: number) {
    let agora = Date.now()
    vi.spyOn(Date, 'now').mockImplementation(() => agora)
    esconder(true)
    agora += tempo
    esconder(false)
  }

  it('after 5 minutes at the top asks for the first page', async () => {
    await abrirComDuasPaginas()
    const soltar = segurar()

    await voltarDepoisDe(5 * 60_000)

    await waitFor(() => expect(pedidos()).toHaveLength(1))
    expect(artigo('v2')).toBeInTheDocument()
    await soltar(pagina([visita('v0')]))
    await waitFor(() => expect(artigo('v0')).toBeInTheDocument())
  })

  it.each([
    ['before 5 minutes', 5 * 60_000 - 1, 0],
    ['away from the top', 5 * 60_000, 600],
  ])('%s asks nothing', async (_nome, tempo, altura) => {
    await abrirComDuasPaginas()
    rolar(altura)

    await voltarDepoisDe(tempo)

    expect(pedidos()).toHaveLength(0)
  })
})
