import { act, cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest'
import type { EstadoNovaVisita } from '@/lib/novaVisita'
import { aoChamar, api, limparApi } from '@/test/apiMock'
import { palmas, perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { mudarSessao, prepararSessao, sessaoFalsa, supabase } from '@/test/supabaseMock'
import { encerrarRascunho, gravarRascunho } from './rascunho'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const chave = 'tastebook:rascunho-da-visita'
const recuperamos = 'Recuperamos o que você tinha preenchido.'
const incerto = /Não deu para confirmar se a visita foi publicada/
const cantina = { id: 'r1', name: 'Cantina Aurora', neighborhood: 'Pinheiros', city: palmas, cuisine: { id: 1, name: 'Italiana' } }
const forno = { ...cantina, id: 'r2', name: 'Forno de Pedra' }
const paginas = (items: unknown[]) => ({ status: 200, body: { items, page: 0, size: 20, totalItems: items.length, totalPages: 1 } })
const daCantina: EstadoNovaVisita = { restaurante: { id: 'r1', nome: 'Cantina Aurora' } }
const doForno: EstadoNovaVisita = { restaurante: { id: 'r2', nome: 'Forno de Pedra' } }
const comPrato: EstadoNovaVisita = { ...daCantina, prato: { id: 'p1', nome: 'Tiramisù' } }

const guardado = () => JSON.parse(window.localStorage.getItem(chave) ?? 'null') as Record<string, unknown> | null
let idAntigo = 'antigo-0'
let testes = 0
const rascunho = (troca: Record<string, unknown> = {}) => ({
  id: idAntigo,
  usuario: 'usuario-1',
  entrada: 'outra-entrada',
  salvoEm: Date.now(),
  restaurante: { id: 'r1', nome: 'Cantina Aurora' },
  estrelas: 5,
  pratos: [{ nome: 'Lasanha', nota: '9' }],
  comentario: 'Voltaria.',
  ...troca,
})
const guardar = (troca?: Record<string, unknown>) => window.localStorage.setItem(chave, JSON.stringify(rascunho(troca)))

const chaveDosEnvios = 'tastebook:envios-sem-confirmacao'
const marcas = () => JSON.parse(window.localStorage.getItem(chaveDosEnvios) ?? '[]') as { id: string; restaurante: string }[]
const restaurantesMarcados = () => marcas().map((marca) => marca.restaurante)
const marca = (troca: Record<string, unknown> = {}) => ({ id: 'envio-antigo', usuario: 'usuario-1', restaurante: 'r1', em: Date.now(), ...troca })
const marcar = (...envios: unknown[]) => window.localStorage.setItem(chaveDosEnvios, JSON.stringify(envios.length ? envios : [marca()]))

const comentario = () => screen.getByRole('textbox', { name: 'Como foi a experiência?' })
const nomesDosPratos = () => screen.queryAllByRole('combobox', { name: /Nome do prato/ }).map((campo) => (campo as HTMLInputElement).value)
const publicar = () => userEvent.click(screen.getByRole('button', { name: 'Publicar visita' }))
const comecarDeNovo = () => userEvent.click(screen.getByRole('button', { name: 'Começar de novo' }))
const linkInicio = () => screen.getAllByRole('link', { name: 'Início' })[0]!
const tituloDaTela = () => screen.findByRole('heading', { level: 1, name: 'Nova visita' })
const pronto = async () => {
  await tituloDaTela()
  await screen.findByRole('textbox', { name: 'Como foi a experiência?' })
}

async function abrir(estado?: EstadoNovaVisita, entrada = 'entrada-1') {
  const resultado = renderRota(estado ? { pathname: '/nova-visita', state: estado, key: entrada } : '/nova-visita')
  await pronto()
  return resultado
}

async function escolher(nome = /Cantina Aurora/) {
  await userEvent.type(screen.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }), 'cant')
  await userEvent.click(await screen.findByRole('button', { name: nome }))
}

function segurarEnvio() {
  let soltar: (resposta: { status: number; body?: unknown }) => void = () => {}
  aoChamar('POST', '/api/visits', () => new Promise((resolver) => (soltar = resolver)))
  return async (status: number) => {
    await act(async () => soltar({ status, body: status === 201 ? { id: 'v1' } : {} }))
    await act(() => new Promise((resolver) => setTimeout(resolver, 20)))
  }
}

beforeEach(() => {
  idAntigo = `antigo-${++testes}`
  limparApi()
  api.POST.mockClear()
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
  aoChamar('GET', '/api/feed', { status: 200, body: { items: [] } })
  aoChamar('GET', '/api/restaurants', paginas([cantina, forno]))
  aoChamar('GET', '/api/restaurants/{id}', { status: 200, body: cantina })
  aoChamar('GET', '/api/restaurants/{id}/dishes', paginas([]))
  aoChamar('GET', '/api/restaurants/{id}/visits', { status: 200, body: { items: [] } })
  aoChamar('POST', '/api/visits', { status: 201, body: { id: 'v1' } })
})

afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('saving the draft', () => {
  it('saves what was typed, tied to the account, only after the form changes', async () => {
    await abrir()
    expect(guardado()).toBeNull()

    await escolher()
    await userEvent.click(screen.getByRole('radio', { name: '5 estrelas' }))
    await userEvent.type(screen.getByRole('combobox', { name: 'Nome do prato 1' }), 'Lasanha')
    await userEvent.type(screen.getByRole('textbox', { name: 'Nota do prato 1' }), '9,5')
    await userEvent.type(comentario(), 'Voltaria.')

    expect(guardado()).toMatchObject({
      usuario: 'usuario-1',
      restaurante: { id: 'r1', nome: 'Cantina Aurora' },
      estrelas: 5,
      pratos: [{ nome: 'Lasanha', nota: '9,5' }],
      comentario: 'Voltaria.',
    })
  })

  it('erases it when the person takes the form back to the start', async () => {
    await abrir()
    await userEvent.type(comentario(), 'a')
    expect(guardado()).not.toBeNull()

    await userEvent.clear(comentario())

    expect(guardado()).toBeNull()
    await userEvent.type(comentario(), 'b')
    expect(guardado()).toMatchObject({ comentario: 'b' })
  })

  it('works as before with the storage blocked', async () => {
    for (const metodo of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(Storage.prototype, metodo).mockImplementation(() => {
        throw new Error('bloqueado')
      })
    }
    const { router } = await abrir()
    await escolher()
    await userEvent.type(comentario(), 'Muito bom.')

    await publicar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r1'))
  })

  it('leaves no stale draft behind when the storage is full', async () => {
    await abrir()
    await userEvent.type(comentario(), 'a')
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('cheio')
    })

    await userEvent.type(comentario(), 'b')

    expect(guardado()).toBeNull()
    expect(comentario()).toHaveValue('ab')
  })
})

describe('giving the draft back', () => {
  it('brings everything back after a reload, says so once and still asks before leaving', async () => {
    guardar({ estrelas: 3 })

    await abrir()

    expect(screen.getByText('Cantina Aurora')).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: '3 estrelas' })).toBeChecked()
    expect(nomesDosPratos()).toEqual(['Lasanha'])
    expect(screen.getByRole('textbox', { name: 'Nota do prato 1' })).toHaveValue('9')
    expect(comentario()).toHaveValue('Voltaria.')
    expect(screen.getByText(recuperamos, { selector: '[aria-hidden]' })).toBeInTheDocument()
    await waitFor(() => expect(screen.getByText(recuperamos, { selector: '[role="status"]' })).toBeInTheDocument())
    expect(document.body).toHaveFocus()
    await userEvent.click(linkInicio())
    expect(await screen.findByRole('alertdialog', { name: 'Sair sem publicar?' })).toBeInTheDocument()
  })

  it('keeps the draft when the login expires and gives it back after the sign in', async () => {
    const { router } = await abrir()
    await escolher()
    await userEvent.type(comentario(), 'No meio do caminho.')

    act(() => mudarSessao(null))
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    expect(guardado()).toMatchObject({ comentario: 'No meio do caminho.' })

    act(() => mudarSessao(sessaoFalsa))

    await waitFor(() => expect(router.state.location.pathname).toBe('/nova-visita'))
    await pronto()
    expect(comentario()).toHaveValue('No meio do caminho.')
    expect(screen.getByText('Cantina Aurora')).toBeInTheDocument()
  })

  it('never shows the draft of another account, and erases it', async () => {
    guardar({ usuario: 'outra-pessoa' })

    await abrir()

    expect(comentario()).toHaveValue('')
    expect(screen.queryByText(recuperamos)).not.toBeInTheDocument()
    expect(guardado()).toBeNull()
  })

  it.each([
    ['erases an expired draft', 25, false],
    ['keeps a draft still valid', 1, true],
  ])('when the app opens signed out, it %s', async (_nome, horas, fica) => {
    prepararSessao(null)
    guardar({ salvoEm: Date.now() - horas * 3_600_000 })

    renderRota('/entrar')

    await screen.findByRole('button', { name: 'Entrar' })
    expect(guardado() !== null).toBe(fica)
  })

  it('erases the draft as soon as another account signs in', async () => {
    guardar()
    const { router } = renderRota('/')
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    await screen.findByRole('heading', { level: 1 })
    expect(guardado()).not.toBeNull()

    act(() => mudarSessao({ ...sessaoFalsa, user: { ...sessaoFalsa.user, id: 'usuario-2' } }))

    expect(guardado()).toBeNull()
  })

  it.each([
    ['text that is not JSON', 'isso não é json'],
    ['a plain value', '42'],
    ['stars out of range', JSON.stringify(rascunho({ estrelas: 9 }))],
    ['dishes that are not a list', JSON.stringify(rascunho({ pratos: 'Lasanha' }))],
    ['a dish without score', JSON.stringify(rascunho({ pratos: [{ nome: 'Lasanha' }] }))],
    ['more than twenty dishes', JSON.stringify(rascunho({ pratos: Array.from({ length: 21 }, () => ({ nome: 'a', nota: '' })) }))],
    ['a huge comment', JSON.stringify(rascunho({ comentario: 'a'.repeat(2001) }))],
    ['a restaurant without id', JSON.stringify(rascunho({ restaurante: { id: '', nome: 'x' } }))],
    ['a date in the future', JSON.stringify(rascunho({ salvoEm: Date.now() + 3_600_000 }))],
  ])('throws away a draft with %s', async (_nome, texto) => {
    window.localStorage.setItem(chave, texto)

    await abrir()

    expect(comentario()).toHaveValue('')
    expect(screen.queryByText(recuperamos)).not.toBeInTheDocument()
    expect(guardado()).toBeNull()
  })

  it.each([
    ['23h59', 24 * 60 - 1, 'Voltaria.'],
    ['24h01', 24 * 60 + 1, ''],
  ])('after %s', async (_nome, minutos, texto) => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-24T12:00:00Z'))
    guardar()
    vi.setSystemTime(Date.now() + minutos * 60_000)

    await abrir()

    expect(comentario()).toHaveValue(texto)
    expect(guardado() === null).toBe(texto === '')
  })

  it('does not renew the 24 hours just by giving the draft back', async () => {
    const salvoEm = Date.now() - 3_600_000
    guardar({ salvoEm })

    await abrir()

    expect(comentario()).toHaveValue('Voltaria.')
    expect(guardado()).toMatchObject({ salvoEm })
  })

  it('tells that the restaurant is gone and keeps the rest', async () => {
    aoChamar('GET', '/api/restaurants/{id}', { status: 404, body: {} })
    guardar()

    await abrir()

    expect(await screen.findByText('Esse restaurante não está mais no Tastebook. Escolha outro.')).toBeInTheDocument()
    expect(comentario()).toHaveValue('Voltaria.')
    expect(guardado()).toMatchObject({ restaurante: null, comentario: 'Voltaria.' })
  })
})

describe('arriving from the page of a restaurant', () => {
  it('gives back the draft of the same restaurant', async () => {
    guardar()

    await abrir(daCantina)

    expect(comentario()).toHaveValue('Voltaria.')
  })

  it.each([
    ['of another restaurant', {}],
    ['without restaurant', { restaurante: null }],
  ])('keeps the new choice over a draft %s, which lasts until the person starts filling', async (_nome, troca) => {
    guardar(troca)

    await abrir(doForno)

    expect(screen.getByText('Forno de Pedra')).toBeInTheDocument()
    expect(comentario()).toHaveValue('')
    expect(screen.queryByText(recuperamos)).not.toBeInTheDocument()
    expect(guardado()).toMatchObject({ id: idAntigo })

    await userEvent.type(comentario(), 'Novo.')

    expect(guardado()).toMatchObject({ restaurante: { id: 'r2' }, comentario: 'Novo.' })
  })

  it('keeps the draft of one restaurant when another visit is published without changing anything', async () => {
    guardar()
    const { router } = await abrir(doForno)

    await publicar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r2'))
    expect(guardado()).toMatchObject({ id: idAntigo, restaurante: { id: 'r1' }, comentario: 'Voltaria.' })
    for (const [estado, entrada, volta] of [
      [doForno, 'entrada-2', false],
      [daCantina, 'entrada-3', true],
      [undefined, 'entrada-4', true],
    ] as const) {
      cleanup()
      await abrir(estado, entrada)
      expect((comentario() as HTMLTextAreaElement).value, entrada).toBe(volta ? 'Voltaria.' : '')
    }
  })

  it('gives back after a reload even when the person had changed the restaurant', async () => {
    guardar({ entrada: 'entrada-1' })

    await abrir(doForno, 'entrada-1')

    expect(screen.getByText('Cantina Aurora')).toBeInTheDocument()
    expect(comentario()).toHaveValue('Voltaria.')
  })

  it.each([
    ['in an empty row', [{ nome: '', nota: '' }, { nome: 'Lasanha', nota: '9' }], ['Tiramisù', 'Lasanha']],
    ['in a new row', [{ nome: 'Lasanha', nota: '9' }], ['Lasanha', 'Tiramisù']],
    ['not at all when it is already there', [{ nome: 'TIRAMISU', nota: '8' }], ['TIRAMISU']],
  ])('adds the chosen dish %s', async (_nome, pratos, esperados) => {
    guardar({ pratos })

    await abrir(comPrato)

    expect(nomesDosPratos()).toEqual(esperados)
  })

  it('gives back twenty filled dishes without the chosen one', async () => {
    const pratos = Array.from({ length: 20 }, (_, indice) => ({ nome: `Prato ${indice}`, nota: '' }))
    guardar({ pratos })

    await abrir(comPrato)

    expect(nomesDosPratos()).toEqual(pratos.map((prato) => prato.nome))
  })
})

describe('"Começar de novo"', () => {
  it('empties the form and the draft, and moves the focus to the first question', async () => {
    guardar()
    await abrir()

    await comecarDeNovo()

    expect(screen.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' })).toHaveValue('')
    expect(screen.getByRole('radio', { name: '4 estrelas' })).toBeChecked()
    expect(comentario()).toHaveValue('')
    expect(nomesDosPratos()).toEqual([''])
    expect(screen.queryByText(recuperamos)).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Onde você comeu?' })).toHaveFocus()
    expect(guardado()).toBeNull()
  })

  it('goes back to the restaurant and the dish of the page the person came from', async () => {
    guardar()
    await abrir(comPrato)

    await comecarDeNovo()

    expect(screen.getByText('Cantina Aurora')).toBeInTheDocument()
    expect(nomesDosPratos()).toEqual(['Tiramisù'])
    expect(comentario()).toHaveValue('')
    expect(guardado()).toBeNull()
  })
})

describe('when the draft is erased', () => {
  it('is after publishing, even with typing while it was being sent', async () => {
    const responder = segurarEnvio()
    const { router } = await abrir()
    await escolher()
    await publicar()
    await userEvent.type(comentario(), 'Mais uma coisa.')
    expect(restaurantesMarcados()).toEqual(['r1'])

    await responder(201)

    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r1'))
    expect(guardado()).toBeNull()
    expect(marcas()).toEqual([])
  })

  it('is when the person confirms "Sair", not when they stay', async () => {
    const { router } = await abrir()
    await userEvent.type(comentario(), 'a')

    await userEvent.click(linkInicio())
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar editando' }))
    expect(guardado()).not.toBeNull()
    await userEvent.click(linkInicio())
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(guardado()).toBeNull()
  })

  it('is when the person signs out of the account', async () => {
    guardar()
    renderRota('/perfil')

    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))

    await waitFor(() => expect(guardado()).toBeNull())
    expect(supabase.auth.signOut).toHaveBeenCalled()
  })

  it('is when the sign out answers an error after dropping the session', async () => {
    guardar()
    supabase.auth.signOut.mockImplementationOnce(async () => {
      mudarSessao(null)
      return { error: new Error('renovação recusada') }
    })
    renderRota('/perfil')

    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))

    await waitFor(() => expect(guardado()).toBeNull())
  })

  it('is when another account signs in with the form open, which empties', async () => {
    await abrir()
    await userEvent.type(comentario(), 'Segredo da conta A.')
    expect(guardado()).not.toBeNull()

    act(() => mudarSessao({ ...sessaoFalsa, user: { ...sessaoFalsa.user, id: 'usuario-2' } }))

    await waitFor(() => expect(comentario()).toHaveValue(''))
    expect(screen.queryByText(recuperamos)).not.toBeInTheDocument()
    expect(guardado()).toBeNull()
  })

  it('is not when the sign out fails', async () => {
    guardar()
    supabase.auth.signOut.mockResolvedValueOnce({ error: new Error('falhou') })
    renderRota('/perfil')

    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))

    expect(await screen.findByRole('alert')).toBeInTheDocument()
    expect(guardado()).not.toBeNull()
  })
})

describe('the mark of a send without confirmation', () => {
  async function perderOLoginEnviando() {
    const responder = segurarEnvios()
    const { router } = await abrir()
    await escolher()
    await userEvent.type(comentario(), 'Enviando.')
    await publicar()
    await waitFor(() => expect(api.POST).toHaveBeenCalled())
    act(() => mudarSessao(null))
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    return { router, responder: (status: number) => responder(0, status) }
  }

  it('is written before the request leaves, apart from the draft', async () => {
    let noEnvio: unknown[] = []
    aoChamar('POST', '/api/visits', () => {
      noEnvio = [marcas(), guardado()]
      return { status: 503, body: {} }
    })
    await abrir(daCantina)

    await publicar()

    await waitFor(() =>
      expect(noEnvio).toEqual([[{ id: expect.any(String), usuario: 'usuario-1', restaurante: 'r1', em: expect.any(Number) }], null]),
    )
    expect(guardado()).toBeNull()
  })

  it.each([
    ['leaves on success seen on the screen', 201, []],
    ['leaves on a sure refusal', 429, []],
    ['stays when nothing is known', 503, ['r1']],
  ])('%s', async (_nome, status, ficam) => {
    aoChamar('POST', '/api/visits', { status, body: status === 201 ? { id: 'v1' } : {} })
    await abrir(daCantina)

    await publicar()

    await waitFor(() => expect(api.POST).toHaveBeenCalled())
    await waitFor(() => expect(restaurantesMarcados()).toEqual(ficam))
  })

  it.each([
    ['stays when the success arrives after the screen is gone', 201, ['r1']],
    ['leaves when the refusal arrives after the screen is gone', 401, []],
    ['stays when the late answer says nothing', 503, ['r1']],
  ])('%s', async (_nome, status, ficam) => {
    const { responder } = await perderOLoginEnviando()

    await responder(status)

    expect(restaurantesMarcados()).toEqual(ficam)
  })

  it('leaves only for the restaurant whose confirmation was seen', async () => {
    marcar(marca(), marca({ id: 'outro', restaurante: 'r2' }))
    const { router } = await abrir(daCantina)

    await publicar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r1'))
    expect(restaurantesMarcados()).toEqual(['r2'])
  })

  it('stays after "Começar de novo" and "Sair" of the form', async () => {
    marcar()
    guardar()
    const { router } = await abrir(daCantina)

    await comecarDeNovo()
    expect(avisos()).toHaveLength(1)
    await userEvent.type(comentario(), 'a')
    await userEvent.click(linkInicio())
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(guardado()).toBeNull()
    expect(restaurantesMarcados()).toEqual(['r1'])
  })

  it('leaves when the person signs out of the account', async () => {
    marcar()
    renderRota('/perfil')

    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))

    await waitFor(() => expect(marcas()).toEqual([]))
  })

  it('leaves when another account signs in', async () => {
    marcar()
    await abrir(daCantina)

    act(() => mudarSessao({ ...sessaoFalsa, user: { ...sessaoFalsa.user, id: 'usuario-2' } }))

    await waitFor(() => expect(avisos()).toHaveLength(0))
    expect(marcas()).toEqual([])
  })

  it.each([
    ['older than 24 hours', marca({ em: Date.now() - 25 * 3_600_000 })],
    ['from another account', marca({ usuario: 'usuario-2' })],
    ['without a restaurant', marca({ restaurante: 7 })],
    ['with a broken time', marca({ em: 'ontem' })],
    ['that is not an object', 'r1'],
  ])('is ignored when %s', async (_nome, envio) => {
    marcar(envio)

    await abrir(daCantina)

    expect(avisos()).toHaveLength(0)
    expect(marcas()).toEqual([])
  })

  it('ignores a list that cannot be read', async () => {
    window.localStorage.setItem(chaveDosEnvios, '{quebrado')

    await abrir(daCantina)

    expect(avisos()).toHaveLength(0)
  })
})

describe('the warning of a send without confirmation', () => {
  function contarAvisosNovos() {
    let novos = 0
    const observador = new MutationObserver((mudancas) => {
      for (const no of mudancas.flatMap((mudanca) => [...mudanca.addedNodes])) {
        if (no instanceof HTMLElement && (no.matches('[role="alert"]') || no.querySelector('[role="alert"]'))) {
          novos += 1
        }
      }
    })
    observador.observe(document.body, { childList: true, subtree: true })
    return () => {
      observador.disconnect()
      return novos
    }
  }
  const escolha = () => screen.getByRole('button', { name: 'Trocar' })
  const pergunta = () => screen.getByRole('heading', { level: 2, name: 'O que você provou?' })
  const vemDepois = (antes: Node, depois: Node) => Boolean(antes.compareDocumentPosition(depois) & Node.DOCUMENT_POSITION_FOLLOWING)

  it('sits right below the chosen restaurant, with the link, without stopping the publication', async () => {
    marcar()
    const { router } = await abrir(daCantina)

    const [aviso] = avisos()
    expect(vemDepois(escolha(), aviso!)).toBe(true)
    expect(vemDepois(aviso!, pergunta())).toBe(true)
    expect(linkDoAviso()).toHaveAttribute('href', '/r/r1')
    expect(screen.queryByText(recuperamos)).not.toBeInTheDocument()

    await publicar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r1'))
  })

  it('follows the restaurant chosen by search and by "Trocar"', async () => {
    marcar()
    await abrir()
    expect(avisos()).toHaveLength(0)

    await escolher()
    expect(linkDoAviso()).toHaveAttribute('href', '/r/r1')
    await trocar()
    expect(avisos()).toHaveLength(0)
    await escolher(/Forno de Pedra/)

    expect(avisos()).toHaveLength(0)
  })

  it('shows nothing new while the first send is on its way', async () => {
    const responder = segurarEnvios()
    await abrir(daCantina)
    const contar = contarAvisosNovos()

    await publicar()
    await waitFor(() => expect(api.POST).toHaveBeenCalled())

    expect(contar()).toBe(0)
    await responder(0, 503)
    expect(avisos()).toHaveLength(1)
  })

  it('is a single one after the first and after the second send without answer', async () => {
    aoChamar('POST', '/api/visits', { status: 503, body: {} })
    await abrir(daCantina)

    for (const envios of [1, 2]) {
      await publicar()
      await waitFor(() => expect(restaurantesMarcados()).toHaveLength(envios))
      await waitFor(() => expect(avisos()).toHaveLength(1))
      expect(vemDepois(avisos()[0]!, pergunta())).toBe(true)
      expect(linkDoAviso()).toHaveAttribute('href', '/r/r1')
    }
  })

  it('does not count a second click while sending', async () => {
    const responder = segurarEnvios()
    await abrir(daCantina)

    const botao = screen.getByRole('button', { name: 'Publicar visita' })
    await userEvent.click(botao)
    await userEvent.click(botao)
    await responder(0, 429)

    expect(api.POST).toHaveBeenCalledTimes(1)
    expect(marcas()).toEqual([])
  })

  it('keeps pointing to the restaurant sent when it changes during the send', async () => {
    const responder = segurarEnvios()
    await abrir(daCantina)
    await publicar()
    await trocar()
    await escolher(/Forno de Pedra/)

    await responder(0, 503)

    expect(avisos()).toHaveLength(1)
    expect(within(avisos()[0]!).getByRole('link', { name: 'Abrir a página de Cantina Aurora em outra aba' })).toHaveAttribute('href', '/r/r1')
    await trocar()
    expect(linkDoAviso()).toHaveAttribute('href', '/r/r1')
    await escolher()
    expect(avisos()).toHaveLength(1)
  })

  it('keeps the failed one beside the mark of the restaurant chosen afterwards', async () => {
    marcar(marca({ restaurante: 'r2' }))
    aoChamar('POST', '/api/visits', { status: 503, body: {} })
    await abrir(daCantina)
    await publicar()
    await waitFor(() => expect(avisos()).toHaveLength(1))

    await trocar()
    await escolher(/Forno de Pedra/)

    expect(avisos()).toHaveLength(1)
    expect(enderecos(avisos()[0]!).map(([, endereco]) => endereco)).toEqual(['/r/r2', '/r/r1'])
  })

  it('still shows with the storage blocked', async () => {
    for (const metodo of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(Storage.prototype, metodo).mockImplementation(() => {
        throw new Error('bloqueado')
      })
    }
    aoChamar('POST', '/api/visits', { status: 503, body: {} })
    await abrir(daCantina)

    await publicar()

    await waitFor(() => expect(avisos()).toHaveLength(1))
    expect(linkDoAviso()).toHaveAttribute('href', '/r/r1')
  })

  it('appears when another tab writes the mark', async () => {
    await abrir(daCantina)

    marcar()
    act(() => void window.dispatchEvent(new StorageEvent('storage')))

    expect(avisos()).toHaveLength(1)
  })

  it('never shows the mark of another account, even one written by another tab', async () => {
    await abrir(daCantina)

    marcar(marca({ usuario: 'usuario-2' }))
    act(() => void window.dispatchEvent(new StorageEvent('storage')))

    expect(avisos()).toHaveLength(0)
  })

  it('tells again when the restaurant is chosen, after an unchanged send cut by the login', async () => {
    segurarEnvios()
    const { router } = await abrir(daCantina)
    await publicar()
    await waitFor(() => expect(api.POST).toHaveBeenCalled())

    await perderEVoltar(router)
    expect(screen.queryByText(recuperamos)).not.toBeInTheDocument()
    await escolher()

    expect(avisos()).toHaveLength(1)
  })

  it('goes away from the open form when the old send is refused late', async () => {
    const responder = segurarEnvios()
    const { router } = await abrir()
    await escolher()
    await publicar()
    await waitFor(() => expect(api.POST).toHaveBeenCalled())
    await perderEVoltar(router)
    expect(avisos()).toHaveLength(1)

    await responder(0, 401)

    expect(avisos()).toHaveLength(0)
  })

  it('does not ask before leaving when nothing else was filled', async () => {
    marcar()
    const { router } = await abrir(daCantina)

    await userEvent.click(linkInicio())

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('comes back with the draft after the login expires', async () => {
    const responder = segurarEnvios()
    const { router } = await abrir()
    await escolher()
    await userEvent.type(comentario(), 'Enviando.')
    await publicar()
    await waitFor(() => expect(api.POST).toHaveBeenCalled())

    await perderEVoltar(router)

    expect(comentario()).toHaveValue('Enviando.')
    expect(avisos()).toHaveLength(1)
    await responder(0, 503)
    expect(avisos()).toHaveLength(1)
  })
})

describe('a late write', () => {
  it('does not bring back a draft that was closed', () => {
    const conteudo = { restaurante: null, estrelas: 4, pratos: [], comentario: 'Tarde demais.' }
    const atual = { ...conteudo, id: 'encerrado', entrada: 'x' }
    gravarRascunho('usuario-1', atual)

    encerrarRascunho('encerrado')
    gravarRascunho('usuario-1', atual)

    expect(guardado()).toBeNull()
  })

  it('does not let a late success erase the draft started afterwards', async () => {
    const responder = segurarEnvio()
    const { router } = await abrir()
    await escolher()
    await userEvent.type(comentario(), 'Primeira.')
    await publicar()
    await userEvent.click(linkInicio())
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(guardado()).toBeNull()
    await act(() => router.navigate('/nova-visita'))
    await pronto()
    await userEvent.type(comentario(), 'Segunda.')

    await responder(201)

    expect(guardado()).toMatchObject({ comentario: 'Segunda.' })
  })

  it('keeps what was typed while sending when the visit is refused', async () => {
    const responder = segurarEnvio()
    await abrir(daCantina)
    await publicar()
    await userEvent.type(comentario(), 'Digitado no envio.')

    await responder(429)

    expect(guardado()).toMatchObject({ comentario: 'Digitado no envio.' })
    expect(marcas()).toEqual([])
  })
})

const avisos = () => screen.queryAllByRole('alert').filter((alerta) => incerto.test(alerta.textContent))
const linkDoAviso = () => within(avisos()[0]!).getByRole('link', { name: 'Abrir a página do restaurante em outra aba' })
const trocar = () => userEvent.click(screen.getByRole('button', { name: 'Trocar' }))

function segurarEnvios() {
  const soltar: ((resposta: { status: number; body?: unknown }) => void)[] = []
  aoChamar('POST', '/api/visits', () => new Promise((resolver) => soltar.push(resolver)))
  return async (envio: number, status: number) => {
    await act(async () => soltar[envio]!({ status, body: status === 201 ? { id: 'v1' } : {} }))
    await act(() => new Promise((resolver) => setTimeout(resolver, 20)))
  }
}

async function perderEVoltar(router: Awaited<ReturnType<typeof abrir>>['router']) {
  act(() => mudarSessao(null))
  await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
  act(() => mudarSessao(sessaoFalsa))
  await waitFor(() => expect(router.state.location.pathname).toBe('/nova-visita'))
  await pronto()
}

describe('the paths that published twice without a warning', () => {
  async function publicarSemResposta() {
    segurarEnvios()
    await abrir()
    await escolher()
    await publicar()
    await waitFor(() => expect(api.POST).toHaveBeenCalled())
  }

  async function chegarDeNovoPorR1() {
    cleanup()
    await abrir(daCantina, 'entrada-9')
    expect(avisos()).toHaveLength(1)
    expect(linkDoAviso()).toHaveAttribute('href', '/r/r1')
  }

  it('after typing on the page of another restaurant', async () => {
    await publicarSemResposta()
    cleanup()
    await abrir(doForno, 'entrada-2')
    await userEvent.type(comentario(), 'a')

    await chegarDeNovoPorR1()
  })

  it('after "Trocar" on the page of another restaurant', async () => {
    await publicarSemResposta()
    cleanup()
    await abrir(doForno, 'entrada-2')
    await trocar()

    await chegarDeNovoPorR1()
  })

  it('after changing the restaurant while it was being sent', async () => {
    await publicarSemResposta()
    await trocar()
    await escolher(/Forno de Pedra/)

    await chegarDeNovoPorR1()
  })
})

describe('the small ones from QA', () => {
  it('saves the dish added by the page of the restaurant at once', async () => {
    const salvoEm = Date.now() - 3_600_000
    guardar({ salvoEm })

    await abrir(comPrato)

    expect(guardado()).toMatchObject({ pratos: [{ nome: 'Lasanha', nota: '9' }, { nome: 'Tiramisù', nota: '' }] })
    expect(guardado()!.salvoEm).toBeGreaterThan(salvoEm)
  })

  it('gives the restored draft a new id, without renewing the 24 hours', async () => {
    const salvoEm = Date.now() - 3_600_000
    guardar({ salvoEm })

    await abrir()

    expect(guardado()!.id).not.toBe(idAntigo)
    expect(guardado()).toMatchObject({ salvoEm, comentario: 'Voltaria.' })
  })

  it('keeps saving what is typed when the old publication answers late', async () => {
    const responder = segurarEnvios()
    const { router } = await abrir()
    await escolher()
    await userEvent.type(comentario(), 'Enviado.')
    await publicar()
    await perderEVoltar(router)

    await responder(0, 201)
    await userEvent.type(comentario(), ' Mais.')

    expect(guardado()).toMatchObject({ comentario: 'Enviado. Mais.' })
  })

  it('a late 429 of the first publication keeps the warning of the second', async () => {
    const responder = segurarEnvios()
    const { router } = await abrir()
    await escolher()
    await publicar()
    await userEvent.type(comentario(), 'a')
    await perderEVoltar(router)
    await publicar()
    await waitFor(() => expect(api.POST).toHaveBeenCalledTimes(2))

    await responder(0, 429)
    cleanup()
    await abrir(daCantina, 'entrada-9')

    expect(avisos()).toHaveLength(1)
  })

  it.each([
    [120, true],
    [121, false],
  ])('reads a restaurant name of %i letters: %s', async (letras, fica) => {
    guardar({ restaurante: { id: 'r1', nome: 'a'.repeat(letras) } })

    await abrir()

    expect(guardado() !== null).toBe(fica)
  })
})

describe('a draft equal to the starting point of the arrival', () => {
  it.each([
    ['only the restaurant', [{ nome: '', nota: '' }], daCantina],
    ['the restaurant and the dish of the page', [{ nome: 'Tiramisù', nota: '' }], comPrato],
  ])('does not survive the publication: %s', async (_nome, pratos, estado) => {
    guardar({ estrelas: 4, pratos, comentario: '' })
    const { router } = await abrir(estado)
    expect(guardado()).toBeNull()

    await publicar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r1'))
    expect(guardado()).toBeNull()
  })
})

describe('trying again after a send without answer', () => {
  async function tentarDeNovo(segunda: number) {
    const responder = segurarEnvios()
    await abrir(daCantina)
    await publicar()
    await responder(0, 503)
    await waitFor(() => expect(avisos()).toHaveLength(1))
    const primeiro = avisos()[0]!
    const mensagem = mensagemDe(primeiro)

    await publicar()
    await waitFor(() => expect(api.POST).toHaveBeenCalledTimes(2))

    expect(avisos()).toHaveLength(1)
    expect(avisos()[0]).toBe(primeiro)
    expect(mensagemDe(primeiro)).toBe(mensagem)
    await responder(1, segunda)
    return { primeiro, mensagem }
  }

  it('keeps the warning in place while sending, and announces the second answer', async () => {
    const { primeiro, mensagem } = await tentarDeNovo(503)

    expect(avisos()).toHaveLength(1)
    expect(avisos()[0]).toBe(primeiro)
    expect(mensagemDe(primeiro)).not.toBe(mensagem)
  })

  it('shows the limit below and keeps the warning of the first send in place on a 429', async () => {
    await tentarDeNovo(429)

    expect(screen.getAllByRole('alert')).toHaveLength(2)
    expect(avisos()).toHaveLength(1)
    expect(screen.getAllByRole('alert')[1]).toHaveTextContent('limite')
  })
})

const escolhaDoRestaurante = () => screen.getByRole('button', { name: 'Trocar' })
const perguntaDosPratos = () => screen.getByRole('heading', { level: 2, name: 'O que você provou?' })
const antesDe = (antes: Node, depois: Node) => Boolean(antes.compareDocumentPosition(depois) & Node.DOCUMENT_POSITION_FOLLOWING)
const mensagemDe = (aviso: HTMLElement) => within(aviso).getByText(incerto)
const enderecos = (aviso: HTMLElement) =>
  within(aviso)
    .getAllByRole('link')
    .map((link) => [link.textContent, link.getAttribute('href')])

describe('one place for the warning', () => {
  it('stays the same element, with the focus on its link, when the answer is uncertain', async () => {
    marcar()
    const responder = segurarEnvios()
    const rolar = vi.fn()
    Element.prototype.scrollIntoView = rolar
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, 'scrollIntoView'))
    await abrir(daCantina)
    const [aviso] = avisos()
    const link = linkDoAviso()
    const mensagem = mensagemDe(aviso!)

    await publicar()
    link.focus()
    await responder(0, 503)

    expect(avisos()).toHaveLength(1)
    expect(avisos()[0]).toBe(aviso)
    expect(link).toHaveFocus()
    expect(mensagemDe(aviso!)).not.toBe(mensagem)
    expect(antesDe(escolhaDoRestaurante(), aviso!)).toBe(true)
    expect(antesDe(aviso!, perguntaDosPratos())).toBe(true)
    expect(rolar.mock.instances).toContain(aviso)
  })

  it('keeps the link focused through a second answer without the storage', async () => {
    for (const metodo of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(Storage.prototype, metodo).mockImplementation(() => {
        throw new Error('bloqueado')
      })
    }
    const responder = segurarEnvios()
    await abrir(daCantina)
    await publicar()
    await responder(0, 503)
    const link = linkDoAviso()

    await publicar()
    link.focus()
    await responder(1, 503)

    expect(link).toHaveFocus()
  })

  it.each([
    ['an invalid grade', async () => {
      await userEvent.type(screen.getByRole('textbox', { name: 'Nota do prato 1' }), '99')
    }],
    ['no connection', async () => {
      vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
    }],
    ['the limit', async () => {
      aoChamar('POST', '/api/visits', { status: 429, body: {} })
    }],
  ])('does not move nor announce again with %s after it', async (_nome, preparar) => {
    aoChamar('POST', '/api/visits', { status: 503, body: {} })
    await abrir(daCantina)
    await publicar()
    await waitFor(() => expect(avisos()).toHaveLength(1))
    const [aviso] = avisos()
    const mensagem = mensagemDe(aviso!)
    await preparar()

    await publicar()
    await act(() => new Promise((resolver) => setTimeout(resolver, 20)))

    expect(avisos()).toHaveLength(1)
    expect(avisos()[0]).toBe(aviso)
    expect(mensagemDe(aviso!)).toBe(mensagem)
    expect(antesDe(aviso!, perguntaDosPratos())).toBe(true)
  })

  it('tells both when the send of one fails with another marked restaurant chosen', async () => {
    marcar(marca({ restaurante: 'r2' }))
    const responder = segurarEnvios()
    await abrir(daCantina)
    await publicar()
    await trocar()
    await escolher(/Forno de Pedra/)

    await responder(0, 503)

    expect(avisos()).toHaveLength(1)
    expect(enderecos(avisos()[0]!)).toEqual([
      ['Abrir a página de Forno de Pedra em outra aba', '/r/r2'],
      ['Abrir a página de Cantina Aurora em outra aba', '/r/r1'],
    ])
  })
})

describe('the stored draft equal to what was published', () => {
  async function publicarComOutroId(troca: Record<string, unknown>) {
    const responder = segurarEnvios()
    const { router } = await abrir()
    await escolher()
    await userEvent.type(comentario(), 'Voltaria.')
    await publicar()
    window.localStorage.setItem(chave, JSON.stringify({ ...guardado(), id: 'de-outra-aba', ...troca }))

    await responder(0, 201)

    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r1'))
  }

  it('goes away even after another tab took it over', async () => {
    await publicarComOutroId({ entrada: 'outra', pratos: [{ nome: '', nota: '' }, { nome: '', nota: '' }] })

    expect(guardado()).toBeNull()
  })

  it.each([
    ['another comment', { comentario: 'Outra.' }],
    ['another grade', { estrelas: 2 }],
    ['another dish', { pratos: [{ nome: 'Sopa', nota: '' }] }],
    ['another restaurant', { restaurante: { id: 'r2', nome: 'Forno de Pedra' } }],
  ])('stays with %s', async (_nome, troca) => {
    await publicarComOutroId(troca)

    expect(guardado()).toMatchObject({ id: 'de-outra-aba' })
  })
})
