import { focusManager, onlineManager } from '@tanstack/react-query'
import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api, aoChamar, limparApi, type Chamada } from '@/test/apiMock'
import { perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const restaurante = { id: 'r1', name: 'Cantina Aurora', neighborhood: 'Pinheiros' }
const visita = { id: 'v1', author: { username: 'bia', displayName: 'Bia Lopes' }, restaurant: restaurante, stars: 5, dishes: [] }
const prato = { id: 'p1', name: 'Burrata', ratingCount: 0 }
const avaliacao = { id: 'a1', author: { username: 'bia', displayName: 'Bia Lopes' }, score: 95 }

const porCursor = (items: unknown[], mais = false) => ({ items, nextCursor: mais ? 'abc' : null })
const porPagina = (items: unknown[], mais = false) => ({
  items,
  page: 0,
  size: 20,
  totalItems: items.length,
  totalPages: mais ? 2 : 1,
})

type Lista = {
  nome: string
  rota: string
  caminho: string
  item: unknown
  corpo: (items: unknown[], mais?: boolean) => unknown
  mais: string
  digitar?: boolean
}

const listas: Lista[] = [
  { nome: 'the feed', rota: '/', caminho: '/api/feed', item: visita, corpo: porCursor, mais: 'Mostrar mais' },
  { nome: 'the search', rota: '/buscar?q=can', caminho: '/api/restaurants', item: restaurante, corpo: porPagina, mais: 'Mostrar mais' },
  { nome: '"Quem já foi"', rota: '/r/r1', caminho: '/api/restaurants/{id}/visits', item: visita, corpo: porCursor, mais: 'Ver mais visitas' },
  { nome: 'the menu', rota: '/r/r1', caminho: '/api/restaurants/{id}/dishes', item: prato, corpo: porPagina, mais: 'Mostrar mais' },
  { nome: 'the ratings', rota: '/r/r1', caminho: '/api/dishes/{id}/ratings', item: avaliacao, corpo: porCursor, mais: 'Ver mais avaliações' },
  {
    nome: 'the search of the new visit',
    rota: '/nova-visita',
    caminho: '/api/restaurants',
    item: restaurante,
    corpo: porPagina,
    mais: 'Mostrar mais',
    digitar: true,
  },
]

const ok = (body: unknown) => ({ status: 200, body })
const falha = { status: 503, body: {} }
const pedidos = (caminho: string) => api.GET.mock.calls.filter(([chamado]) => chamado === caminho).length
const ehSeguinte = (chamada: Chamada) => Boolean(chamada.params?.query?.cursor || chamada.params?.query?.page)

function segurar() {
  let soltar: (resposta: { status: number; body: unknown }) => void = () => {}
  const tratador = () => new Promise<{ status: number; body: unknown }>((resolver) => (soltar = resolver))
  return { tratador, soltar: (resposta: { status: number; body: unknown }) => act(async () => soltar(resposta)) }
}

async function abrir({ rota, digitar }: Lista) {
  const resultado = renderRota(rota)
  if (digitar) {
    await userEvent.type(await screen.findByRole('searchbox', { name: 'Busque pelo nome ou bairro' }), 'can')
  }
  return resultado
}

beforeEach(() => {
  limparApi()
  api.GET.mockClear()
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', ok(perfilDaAna))
  aoChamar('GET', '/api/restaurants', ok(porPagina([])))
  aoChamar('GET', '/api/restaurants/{id}', ok(restaurante))
  aoChamar('GET', '/api/restaurants/{id}/dishes', ok(porPagina([prato])))
  aoChamar('GET', '/api/restaurants/{id}/visits', ok(porCursor([])))
  aoChamar('GET', '/api/dishes/{id}/ratings', ok(porCursor([])))
})

describe.each(listas)('states of $nome', (lista) => {
  const vazio = () => lista.corpo([])
  const comItens = () => lista.corpo([lista.item])

  it('has a sign while the first request is on the way', async () => {
    const pedido = segurar()
    aoChamar('GET', lista.caminho, pedido.tratador)

    const { queryClient } = await abrir(lista)

    await waitFor(() => expect(pedidos(lista.caminho)).toBe(1))
    await waitFor(() => expect(queryClient.isFetching()).toBe(1))
    expect(screen.getAllByRole('status').some((aviso) => /Carregando|Buscando/.test(aviso.textContent ?? ''))).toBe(true)
  })

  it.each([
    ['no data', null],
    ['an empty list', vazio],
    ['items', comItens],
  ])('keeps the error with its button loading while trying again with %s', async (_nome, guardado) => {
    aoChamar('GET', lista.caminho, guardado ? ok(guardado()) : falha)
    const { queryClient } = await abrir(lista)
    if (guardado) {
      await waitFor(() => expect(pedidos(lista.caminho)).toBe(1))
      await waitFor(() => expect(queryClient.isFetching()).toBe(0))
      aoChamar('GET', lista.caminho, falha)
      await act(() => queryClient.refetchQueries({ type: 'active' }))
    }
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' })
    const pedido = segurar()
    aoChamar('GET', lista.caminho, pedido.tratador)
    const antes = pedidos(lista.caminho)

    await userEvent.click(botao)
    expect(botao).toHaveAccessibleName('Tentando de novo…')
    expect(botao).toHaveAttribute('aria-disabled', 'true')
    expect(botao).toHaveFocus()
    expect(within(screen.getByRole('alert')).getByRole('button')).toBe(botao)
    await userEvent.click(botao)
    expect(pedidos(lista.caminho)).toBe(antes + 1)

    await pedido.soltar(falha)
    await waitFor(() => expect(botao).toHaveAccessibleName('Tentar de novo'))
    expect(botao).toHaveFocus()

    await userEvent.click(botao)
    await pedido.soltar(ok(comItens()))
    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })

  it('offers no next page while the update of the list has failed', async () => {
    aoChamar('GET', lista.caminho, ok(lista.corpo([lista.item], true)))
    const { queryClient } = await abrir(lista)
    await screen.findByRole('button', { name: lista.mais })
    aoChamar('GET', lista.caminho, falha)

    await act(() => queryClient.refetchQueries({ type: 'active' }))

    expect(await screen.findByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: lista.mais })).not.toBeInTheDocument()
  })

  it('keeps the warning of the next page while it is asked again', async () => {
    const seguinte = segurar()
    let primeiraVez = true
    aoChamar('GET', lista.caminho, (chamada) => {
      if (!ehSeguinte(chamada)) {
        return ok(lista.corpo([lista.item], true))
      }
      if (primeiraVez) {
        primeiraVez = false
        return falha
      }
      return seguinte.tratador()
    })
    await abrir(lista)
    await userEvent.click(await screen.findByRole('button', { name: lista.mais }))
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' })

    await userEvent.click(tentar)

    expect(tentar).toHaveAccessibleName('Carregando…')
    expect(screen.getByRole('alert')).toBeInTheDocument()
  })
})

describe('list with a failed next page', () => {
  const comProximaRecusada = (chamada: Chamada) => (ehSeguinte(chamada) ? falha : ok(porCursor([visita], true)))

  async function falharASeguinte() {
    aoChamar('GET', '/api/restaurants/{id}/visits', comProximaRecusada)
    const resultado = renderRota('/r/r1')
    await userEvent.click(await screen.findByRole('button', { name: 'Ver mais visitas' }))
    await screen.findByRole('button', { name: 'Tentar de novo' })
    return resultado
  }

  async function sairEVoltar(router: ReturnType<typeof renderRota>['router']) {
    await act(() => router.navigate('/ranking'))
    await act(() => router.navigate(-1))
    await screen.findByRole('heading', { level: 2, name: 'Quem já foi' })
  }

  it('is not asked again on the way back', async () => {
    const { router } = await falharASeguinte()

    await sairEVoltar(router)

    expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument()
    expect(pedidos('/api/restaurants/{id}/visits')).toBe(2)
  })

  it('is not asked again when the window gets the focus back', async () => {
    await falharASeguinte()

    await act(async () => {
      focusManager.setFocused(false)
      focusManager.setFocused(true)
    })
    focusManager.setFocused(undefined)

    expect(pedidos('/api/restaurants/{id}/visits')).toBe(2)
  })

  it('starts over after a visit is published there', async () => {
    aoChamar('POST', '/api/visits', { status: 201, body: { id: 'v2' } })
    const { router } = await falharASeguinte()
    await act(() => router.navigate('/nova-visita', { state: { restaurante: { id: 'r1', nome: 'Cantina Aurora' } } }))
    await screen.findByRole('button', { name: 'Trocar' })
    aoChamar('GET', '/api/restaurants/{id}/visits', ok(porCursor([{ ...visita, id: 'v2', comment: 'A visita nova.' }, visita])))

    await userEvent.click(screen.getByRole('button', { name: 'Publicar visita' }))

    expect(await screen.findByText('A visita nova.')).toBeInTheDocument()
  })

  it('is not asked again when the connection comes back', async () => {
    await falharASeguinte()

    await act(async () => {
      onlineManager.setOnline(false)
      onlineManager.setOnline(true)
    })

    expect(pedidos('/api/restaurants/{id}/visits')).toBe(2)
  })
})
