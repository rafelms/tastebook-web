import { onlineManager } from '@tanstack/react-query'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, api, limparApi, type Chamada } from '@/test/apiMock'
import { palmas, perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const restaurante = {
  id: 'r1',
  name: 'Cantina Aurora',
  address: 'Rua das Figueiras, 120',
  neighborhood: 'Pinheiros',
  city: palmas,
  cuisine: { id: 1, name: 'Italiana' },
  lat: -10,
  lng: -48,
  rating: 87,
  ratingCount: 23,
}
const bia = { username: 'bia', displayName: 'Bia Lopes', avatarColor: 1 }
const massa = { id: 'p1', name: 'Tagliatelle ao ragu', rating: 91, ratingCount: 12, addedBy: bia }
const burrata = { id: 'p2', name: 'Burrata com tomate', rating: null, ratingCount: 0, addedBy: null }
const avaliacao = { id: 'a1', visitId: 'v1', author: bia, score: 95, comment: 'Volto logo.', createdAt: new Date().toISOString() }
const visita = {
  id: 'v1',
  author: bia,
  stars: 5,
  comment: 'A massa chega no ponto.',
  dishes: [
    { id: 'p1', name: 'Tagliatelle ao ragu', score: 95 },
    { id: 'p2', name: 'Burrata com tomate', score: null },
  ],
  createdAt: new Date(2026, 11, 23, 12, 0).toISOString(),
}

const paginas = (items: unknown[], extra = {}) => ({
  status: 200,
  body: { items, page: 0, size: 20, totalItems: items.length, totalPages: 1, ...extra },
})
const porCursor = (items: unknown[], nextCursor: string | null = null) => ({ status: 200, body: { items, nextCursor } })
const falha = (status: number) => ({ status, body: {} })

const chamadasDe = (rota: string) => api.GET.mock.calls.filter(([caminho]) => caminho === rota)

const secao = (nome: string) => within(screen.getByRole('region', { name: nome }))

async function abrir(caminho = '/r/r1') {
  const resultado = renderRota(caminho)
  await screen.findByRole('heading', { level: 1, name: 'Cantina Aurora' })
  return resultado
}

async function reconectar() {
  await act(async () => {
    onlineManager.setOnline(false)
    onlineManager.setOnline(true)
  })
}

beforeEach(() => {
  limparApi()
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
  aoChamar('GET', '/api/restaurants/{id}', { status: 200, body: restaurante })
  aoChamar('GET', '/api/restaurants/{id}/dishes', paginas([massa, burrata]))
  aoChamar('GET', '/api/dishes/{id}/ratings', ({ params }: Chamada) =>
    porCursor(params?.path?.id === 'p1' ? [avaliacao] : []),
  )
  aoChamar('GET', '/api/restaurants/{id}/visits', porCursor([visita]))
})

describe('restaurant page', () => {
  it('keeps the focus on "Voltar" when the restaurant fails to load', async () => {
    let falhar: ((resposta: ReturnType<typeof falha>) => void) | undefined
    aoChamar('GET', '/api/restaurants/{id}', () => new Promise<ReturnType<typeof falha>>((resolver) => (falhar = resolver)))
    renderRota('/r/r1')
    await waitFor(() => expect(falhar).toBeDefined())
    screen.getByRole('button', { name: 'Voltar' }).focus()

    await act(async () => falhar!(falha(500)))
    await screen.findByRole('button', { name: 'Tentar de novo' })

    expect(screen.getByRole('button', { name: 'Voltar' })).toHaveFocus()
  })

  it('shows the CEP formatted in the address when the restaurant has one', async () => {
    aoChamar('GET', '/api/restaurants/{id}', { status: 200, body: { ...restaurante, postalCode: '77001234' } })
    await abrir()

    const cep = screen.getByText('CEP 77001-234')
    expect(cep).toHaveClass('whitespace-nowrap')
    expect(cep.parentElement).toHaveTextContent('Rua das Figueiras, 120, Palmas, TO, CEP 77001-234')
  })

  it('opens the address in Google Maps in a new tab', async () => {
    await abrir()

    const link = screen.getByRole('link', { name: 'Abrir no Google Maps (abre em nova aba)' })

    expect(new URL(link.getAttribute('href') ?? '').searchParams.get('query')).toContain('Cantina Aurora, Rua das Figueiras, 120, Pinheiros, Palmas, TO')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('has no Google Maps link while loading nor when the restaurant fails to load', async () => {
    let falhar: ((resposta: ReturnType<typeof falha>) => void) | undefined
    aoChamar('GET', '/api/restaurants/{id}', () => new Promise<ReturnType<typeof falha>>((resolver) => (falhar = resolver)))
    renderRota('/r/r1')
    await waitFor(() => expect(falhar).toBeDefined())

    expect(screen.queryByRole('link', { name: /Google Maps/ })).not.toBeInTheDocument()
    await act(async () => falhar!(falha(500)))
    await screen.findByRole('button', { name: 'Tentar de novo' })

    expect(screen.queryByRole('link', { name: /Google Maps/ })).not.toBeInTheDocument()
  })

  it('leaves nothing behind in the address when there is no CEP', async () => {
    aoChamar('GET', '/api/restaurants/{id}', { status: 200, body: { ...restaurante, postalCode: null } })
    await abrir()

    expect(screen.getByText('Rua das Figueiras, 120, Palmas, TO')).toBeInTheDocument()
    expect(screen.queryByText(/null|CEP/)).not.toBeInTheDocument()
  })

  it('shows the header, the rating in tenths and the stars rounded', async () => {
    await abrir()

    expect(screen.getByText('Italiana · Pinheiros')).toBeInTheDocument()
    expect(screen.getByText('Rua das Figueiras, 120, Palmas, TO')).toBeInTheDocument()
    const nota = secao('Nota do restaurante')
    expect(nota.getByText('8,7')).toBeInTheDocument()
    expect(nota.getByText('Nota 4 de 5')).toBeInTheDocument()
    expect(nota.getByText('Média de 23 avaliações de pratos')).toBeInTheDocument()
  })

  it('says when there is no rating', async () => {
    aoChamar('GET', '/api/restaurants/{id}', { status: 200, body: { ...restaurante, rating: null, ratingCount: 0 } })
    await abrir()

    expect(secao('Nota do restaurante').getByText('Sem avaliações ainda.')).toBeInTheDocument()
  })

  it.each([404, 400])('goes to "not found" on a %s', async (status) => {
    aoChamar('GET', '/api/restaurants/{id}', falha(status))
    renderRota('/r/r1')

    expect(await screen.findByRole('heading', { level: 1, name: 'Restaurante não encontrado' })).toBeInTheDocument()
  })

  it('shows the error of the restaurant and tries again', async () => {
    aoChamar('GET', '/api/restaurants/{id}', falha(429))
    renderRota('/r/r1')
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas')

    aoChamar('GET', '/api/restaurants/{id}', { status: 200, body: restaurante })
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Cantina Aurora' })).toBeInTheDocument()
  })

  it('lets each block fail and retry on its own', async () => {
    aoChamar('GET', '/api/restaurants/{id}/dishes', falha(503))
    await abrir()

    const cardapio = secao('Cardápio da galera')
    expect(await cardapio.findByRole('alert')).toHaveTextContent('Algo deu errado')
    expect(await secao('Quem já foi').findByText('A massa chega no ponto.')).toBeInTheDocument()

    aoChamar('GET', '/api/restaurants/{id}/dishes', paginas([massa]))
    await userEvent.click(cardapio.getByRole('button', { name: 'Tentar de novo' }))

    expect(await cardapio.findByRole('button', { name: /Tagliatelle/ })).toBeInTheDocument()
  })

  it('opens the first dish alone and asks only for its ratings', async () => {
    await abrir()

    const primeiro = await screen.findByRole('button', { name: /Tagliatelle/ })
    expect(primeiro).toHaveAttribute('aria-expanded', 'true')
    expect(primeiro).toHaveTextContent('12 avaliações · adicionado por Bia Lopes')
    expect(await screen.findByText('Volto logo.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Burrata/ })).toHaveTextContent('Sem nota ainda')
    expect(screen.getByRole('button', { name: /Burrata/ })).not.toHaveTextContent('adicionado por')
    expect(chamadasDe('/api/dishes/{id}/ratings')).toHaveLength(1)
  })

  it('keeps one dish open at a time and closes the open one', async () => {
    const { router } = await abrir()
    const burrataBotao = await screen.findByRole('button', { name: /Burrata/ })

    await userEvent.click(burrataBotao)
    expect(await screen.findByText('Ninguém deu nota para este prato ainda.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Tagliatelle/ })).toHaveAttribute('aria-expanded', 'false')
    expect(router.state.location.search).toBe('?prato=p2')

    await userEvent.click(burrataBotao)
    expect(burrataBotao).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('link', { name: 'Avaliar este prato' })).not.toBeInTheDocument()
  })

  it.each([
    ['Registrar visita', undefined],
    ['Adicionar um prato ao cardápio', undefined],
    ['Avaliar este prato', { id: 'p1', nome: 'Tagliatelle ao ragu' }],
  ])('"%s" takes the restaurant to the new visit', async (nome, prato) => {
    const { router } = await abrir()

    await userEvent.click(await screen.findByRole('link', { name: nome }))

    expect(router.state.location.pathname).toBe('/nova-visita')
    expect(router.state.location.state).toEqual({ restaurante: { id: 'r1', nome: 'Cantina Aurora' }, veioDaPagina: true, ...(prato && { prato }) })
  })

  it('shows who has been there, leading to the person', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 23, 14, 0))
    const { router } = await abrir()

    const quem = secao('Quem já foi')
    const cartao = within(await quem.findByRole('article', { name: 'Bia Lopes' }))
    expect(cartao.getByText('há 2 h')).toBeInTheDocument()
    expect(cartao.getByText('Nota 5 de 5')).toBeInTheDocument()
    expect(cartao.getAllByRole('listitem').map((item) => item.textContent)).toEqual(['Tagliatelle ao ragu9,5', 'Burrata com tomate'])

    await userEvent.click(cartao.getByRole('link', { name: 'Bia Lopes' }))
    expect(router.state.location.pathname).toBe('/u/bia')
    vi.useRealTimers()
  })

  it('invites the first visit', async () => {
    aoChamar('GET', '/api/restaurants/{id}/visits', porCursor([]))
    await abrir()

    expect(await screen.findByText('Seja o primeiro a ir.')).toBeInTheDocument()
  })

  it('follows the cursor and focuses the first new visit', async () => {
    aoChamar('GET', '/api/restaurants/{id}/visits', ({ params }: Chamada) =>
      params?.query?.cursor ? porCursor([{ ...visita, id: 'v2', comment: 'Segunda.' }]) : porCursor([visita], 'abc'),
    )
    await abrir()

    await userEvent.click(await screen.findByRole('button', { name: 'Ver mais visitas' }))

    await waitFor(() => expect(screen.getByText('Segunda.').closest('li')).toHaveFocus())
    expect(chamadasDe('/api/restaurants/{id}/visits').at(-1)?.[1]?.params?.query).toEqual({ cursor: 'abc', size: 20 })
    expect(screen.queryByRole('button', { name: 'Ver mais visitas' })).not.toBeInTheDocument()
  })

  it('starts over when the cursor is refused', async () => {
    aoChamar('GET', '/api/restaurants/{id}/visits', ({ params }: Chamada) =>
      params?.query?.cursor ? falha(400) : porCursor([visita], 'velho'),
    )
    await abrir()

    await userEvent.click(await screen.findByRole('button', { name: 'Ver mais visitas' }))

    await waitFor(() => expect(chamadasDe('/api/restaurants/{id}/visits')).toHaveLength(3))
    expect(chamadasDe('/api/restaurants/{id}/visits').at(-1)?.[1]?.params?.query).toEqual({ cursor: undefined, size: 20 })
    expect(await screen.findByRole('button', { name: 'Ver mais visitas' })).toBeInTheDocument()
    expect(secao('Quem já foi').queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Quem já foi' })).toHaveFocus()
  })

  it('says when the menu is empty', async () => {
    aoChamar('GET', '/api/restaurants/{id}/dishes', paginas([]))
    await abrir()

    expect(await screen.findByText('Ninguém colocou um prato no cardápio ainda.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Adicionar um prato ao cardápio' })).toBeInTheDocument()
  })

  it('adds the next page of dishes', async () => {
    aoChamar('GET', '/api/restaurants/{id}/dishes', ({ params }: Chamada) =>
      params?.query?.page === 0 ? paginas([massa], { totalPages: 2 }) : paginas([burrata], { page: 1, totalPages: 2 }),
    )
    await abrir()

    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))

    await waitFor(() => expect(screen.getByRole('button', { name: /Burrata/ }).closest('li')).toHaveFocus())
    expect(screen.getByRole('button', { name: /Tagliatelle/ })).toHaveAttribute('aria-expanded', 'true')
  })

  it('follows the cursor of the ratings', async () => {
    aoChamar('GET', '/api/dishes/{id}/ratings', ({ params }: Chamada) =>
      params?.query?.cursor ? porCursor([{ ...avaliacao, id: 'a2', comment: 'Outra.' }]) : porCursor([avaliacao], 'abc'),
    )
    await abrir()

    await userEvent.click(await screen.findByRole('button', { name: 'Ver mais avaliações' }))

    await waitFor(() => expect(screen.getByText('Outra.').closest('li')).toHaveFocus())
  })

  it('shows the error of the ratings and tries again', async () => {
    aoChamar('GET', '/api/dishes/{id}/ratings', falha(429))
    await abrir()
    const cardapio = secao('Cardápio da galera')
    expect(await cardapio.findByRole('alert')).toHaveTextContent('Muitas tentativas')

    aoChamar('GET', '/api/dishes/{id}/ratings', porCursor([avaliacao]))
    await userEvent.click(cardapio.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByText('Volto logo.')).toBeInTheDocument()
  })

  it('shows the error of the visits and tries again', async () => {
    aoChamar('GET', '/api/restaurants/{id}/visits', falha(503))
    await abrir()
    const quem = secao('Quem já foi')
    expect(await quem.findByRole('alert')).toHaveTextContent('Algo deu errado')

    aoChamar('GET', '/api/restaurants/{id}/visits', porCursor([visita]))
    await userEvent.click(quem.getByRole('button', { name: 'Tentar de novo' }))

    expect(await quem.findByText('A massa chega no ponto.')).toBeInTheDocument()
  })

  it('keeps what was loaded when the next page fails', async () => {
    aoChamar('GET', '/api/restaurants/{id}/visits', ({ params }: Chamada) =>
      params?.query?.cursor ? falha(503) : porCursor([visita], 'abc'),
    )
    await abrir()

    await userEvent.click(await screen.findByRole('button', { name: 'Ver mais visitas' }))

    const quem = secao('Quem já foi')
    expect(await quem.findByRole('alert')).toHaveTextContent('Algo deu errado')
    expect(quem.getByText('A massa chega no ponto.')).toBeInTheDocument()
    expect(quem.getByRole('button', { name: 'Tentar de novo' })).toHaveFocus()
  })

  it('does not loop when the first page is refused', async () => {
    aoChamar('GET', '/api/restaurants/{id}/visits', falha(400))
    await abrir()

    expect(await secao('Quem já foi').findByRole('alert')).toBeInTheDocument()
    await new Promise((resolver) => setTimeout(resolver, 100))
    expect(chamadasDe('/api/restaurants/{id}/visits')).toHaveLength(1)
  })

  it('goes to the search from "Voltar" on a direct link', async () => {
    const { router } = await abrir()

    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))

    expect(router.state.location.pathname).toBe('/buscar')
  })

  it('recovers by itself when the connection comes back', async () => {
    aoChamar('GET', '/api/restaurants/{id}', () => Promise.reject(new TypeError('Failed to fetch')))
    renderRota('/r/r1')
    await screen.findByRole('alert')
    aoChamar('GET', '/api/restaurants/{id}', { status: 200, body: restaurante })

    await reconectar()

    expect(await screen.findByRole('heading', { level: 1, name: 'Cantina Aurora' })).toBeInTheDocument()
  })

  it.each([
    ['the menu', '/api/restaurants/{id}/dishes', paginas([massa, burrata]), /Tagliatelle ao ragu/],
    ['the ratings', '/api/dishes/{id}/ratings', porCursor([avaliacao]), 'Volto logo.'],
    ['who has been there', '/api/restaurants/{id}/visits', porCursor([visita]), 'A massa chega no ponto.'],
  ])('recovers %s by itself when the connection comes back', async (_bloco, caminho, resposta, conteudo) => {
    aoChamar('GET', caminho, () => Promise.reject(new TypeError('Failed to fetch')))
    await abrir()
    await screen.findByRole('alert')
    aoChamar('GET', caminho, resposta)

    await reconectar()

    const achado = typeof conteudo === 'string' ? screen.findByText(conteudo) : screen.findByRole('button', { name: conteudo })
    expect(await achado).toBeInTheDocument()
  })
})

describe('"Tentar de novo" by keyboard', () => {
  async function tentar(escopo: () => ReturnType<typeof within>) {
    const botao = await escopo().findByRole('button', { name: 'Tentar de novo' })
    act(() => botao.focus())
    await userEvent.keyboard('{Enter}')
  }

  it.each([
    ['/api/restaurants/{id}/visits', 'Quem já foi', { items: [], nextCursor: null }, 'Seja o primeiro a ir.'],
    ['/api/restaurants/{id}/dishes', 'Cardápio da galera', { items: [], totalItems: 0 }, 'Ninguém colocou um prato no cardápio ainda.'],
  ])('leaves the focus on the title of the section of %s', async (rota, nome, body, depois) => {
    aoChamar('GET', rota, falha(503))
    await abrir()
    await secao(nome).findByRole('alert')
    aoChamar('GET', rota, { status: 200, body })

    await tentar(() => secao(nome))

    expect(await screen.findByText(depois)).toBeInTheDocument()
    expect(secao(nome).getByRole('heading', { level: 2 })).toHaveFocus()
  })

  it('leaves the focus on "Avaliar este prato" for the ratings of a dish', async () => {
    aoChamar('GET', '/api/dishes/{id}/ratings', falha(503))
    await abrir()
    await secao('Cardápio da galera').findByRole('alert')
    aoChamar('GET', '/api/dishes/{id}/ratings', { status: 200, body: { items: [], nextCursor: null } })

    await tentar(() => secao('Cardápio da galera'))

    expect(await screen.findByText('Ninguém deu nota para este prato ainda.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Avaliar este prato' })).toHaveFocus()
  })

  it.each([
    ['on the title of the page when it works', true],
    ['on the button when it fails again', false],
  ])('leaves the focus %s', async (_nome, funciona) => {
    aoChamar('GET', '/api/restaurants/{id}', falha(503))
    renderRota('/r/r1')
    await screen.findByRole('alert', {}, { timeout: 4000 })
    const resposta = funciona ? { status: 200, body: { id: 'r1', name: 'Cantina Aurora' } } : falha(503)
    aoChamar('GET', '/api/restaurants/{id}', () => new Promise((resolver) => setTimeout(() => resolver(resposta), 50)))

    await tentar(() => within(document.body))

    const destino = () =>
      funciona ? screen.getByRole('heading', { level: 1, name: 'Cantina Aurora' }) : screen.getByRole('button', { name: 'Tentar de novo' })
    await screen.findByRole(funciona ? 'heading' : 'button', { name: funciona ? 'Cantina Aurora' : 'Tentar de novo' })
    await waitFor(() => expect(destino()).toHaveFocus())
  })
})
