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

const cantina = {
  id: 'r1',
  name: 'Cantina Aurora',
  neighborhood: 'Graciosa',
  city: palmas,
  cuisine: { id: 1, name: 'Italiana' },
  rating: 87,
  ratingCount: 23,
}
const forno = { ...cantina, id: 'r2', name: 'Forno de Pedra', rating: null, ratingCount: 0 }

const pagina = (items: unknown[], extra = {}) => ({
  status: 200,
  body: { items, page: 0, size: 20, totalItems: items.length, totalPages: 1, ...extra },
})

const chamadas = () => api.GET.mock.calls.filter(([caminho]) => caminho === '/api/restaurants').map(([, c]) => c?.params?.query)

const campo = () => screen.getByRole('searchbox', { name: 'Buscar restaurante' })

async function abrir(caminho = '/buscar') {
  const resultado = renderRota(caminho)
  await screen.findByRole('heading', { level: 1, name: 'Buscar' })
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
  aoChamar('GET', '/api/restaurants', pagina([cantina, forno]))
})

describe('restaurant search', () => {
  it('opens from the home field with the focus on the search', async () => {
    const { router } = renderRota('/')

    await userEvent.click(await screen.findByRole('link', { name: 'Buscar restaurante' }))

    expect(router.state.location.pathname).toBe('/buscar')
    await waitFor(() => expect(campo()).toHaveFocus())
  })

  it('asks for two letters before searching', async () => {
    await abrir()

    await userEvent.type(campo(), ' a ')

    expect(screen.getByText('Digite 2 letras ou mais do nome ou do bairro.')).toBeInTheDocument()
    await new Promise((resolver) => setTimeout(resolver, 400))
    expect(chamadas()).toEqual([])
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('searches after a pause, keeps the term in the URL and lists the results', async () => {
    const { router } = await abrir()

    await userEvent.type(campo(), 'can')

    const link = await screen.findByRole('link', { name: 'Cantina Aurora' })
    const cartao = link.closest('article') as HTMLElement
    expect(within(cartao).getByText('Italiana · Graciosa · Palmas, TO')).toBeInTheDocument()
    expect(within(cartao).getByText('23 avaliações')).toBeInTheDocument()
    expect(cartao).toHaveTextContent('Nota 8,7')
    expect(screen.getByRole('link', { name: 'Forno de Pedra' }).closest('article')).toHaveTextContent('Sem avaliações')
    expect(chamadas()).toEqual([{ q: 'can', page: 0, size: 20 }])
    expect(router.state.location.search).toBe('?q=can')
  })

  it('says when nothing is found', async () => {
    aoChamar('GET', '/api/restaurants', pagina([]))
    await abrir('/buscar?q=zz')

    expect(await screen.findByText('Nenhum restaurante encontrado.')).toBeInTheDocument()
  })

  it.each([
    [429, 'Muitas tentativas'],
    [503, 'Algo deu errado'],
  ])('shows a %s and tries again', async (status, mensagem) => {
    aoChamar('GET', '/api/restaurants', { status, body: {} })
    await abrir('/buscar?q=can')
    expect(await screen.findByRole('alert')).toHaveTextContent(mensagem)

    aoChamar('GET', '/api/restaurants', pagina([cantina]))
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByRole('link', { name: 'Cantina Aurora' })).toBeInTheDocument()
  })

  it('adds the next page and moves the focus to the first new result', async () => {
    aoChamar('GET', '/api/restaurants', ({ params }: Chamada) =>
      params?.query?.page === 0
        ? pagina([cantina], { totalItems: 2, totalPages: 2 })
        : pagina([forno], { page: 1, totalItems: 2, totalPages: 2 }),
    )
    await abrir('/buscar?q=can')

    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))

    await waitFor(() => expect(screen.getByRole('link', { name: 'Forno de Pedra' }).closest('li')).toHaveFocus())
    expect(screen.getByText('2 restaurantes')).toBeInTheDocument()
  })

  it('searches by itself when the connection comes back', async () => {
    aoChamar('GET', '/api/restaurants', () => Promise.reject(new TypeError('Failed to fetch')))
    await abrir('/buscar?q=can')
    await screen.findByRole('alert')
    aoChamar('GET', '/api/restaurants', pagina([cantina]))

    await reconectar()

    expect(await screen.findByRole('link', { name: /Cantina Aurora/ })).toBeInTheDocument()
  })
})

describe('"Tentar de novo" of the search by keyboard', () => {
  it('leaves the focus on the title', async () => {
    aoChamar('GET', '/api/restaurants', { status: 503, body: {} })
    await abrir('/buscar?q=can')
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' })
    aoChamar('GET', '/api/restaurants', pagina([cantina]))

    botao.focus()
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByRole('link', { name: 'Cantina Aurora' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Buscar' })).toHaveFocus()
  })
})
