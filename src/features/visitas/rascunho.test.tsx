import { act, cleanup, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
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
  semConfirmacao: null,
  restaurante: { id: 'r1', nome: 'Cantina Aurora' },
  estrelas: 5,
  pratos: [{ nome: 'Lasanha', nota: '9' }],
  comentario: 'Voltaria.',
  ...troca,
})
const guardar = (troca?: Record<string, unknown>) => window.localStorage.setItem(chave, JSON.stringify(rascunho(troca)))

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
      semConfirmacao: null,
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

  it('replaces the older draft by publishing another visit, even without filling anything', async () => {
    guardar()
    const responder = segurarEnvio()
    const { router } = await abrir(doForno)

    await publicar()

    expect(guardado()).toMatchObject({ restaurante: { id: 'r2' }, semConfirmacao: 'r2' })
    await responder(201)
    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r2'))
    expect(guardado()).toBeNull()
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
    expect(guardado()).toMatchObject({ semConfirmacao: 'r1' })

    await responder(201)

    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r1'))
    expect(guardado()).toBeNull()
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

describe('a publication cut in the middle', () => {
  async function perderOLoginEnviando() {
    const responder = segurarEnvio()
    const { router } = await abrir()
    await escolher()
    await userEvent.type(comentario(), 'Enviando.')
    await publicar()
    await waitFor(() => expect(api.POST).toHaveBeenCalled())
    act(() => mudarSessao(null))
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    return { router, responder }
  }

  it('comes back with the warning above the questions, and the link to the restaurant', async () => {
    const { router } = await perderOLoginEnviando()

    act(() => mudarSessao(sessaoFalsa))
    await waitFor(() => expect(router.state.location.pathname).toBe('/nova-visita'))
    await pronto()

    const alerta = screen.getByRole('alert')
    expect(alerta).toHaveTextContent(incerto)
    expect(within(alerta).getByRole('link', { name: 'Abrir a página do restaurante em outra aba' })).toHaveAttribute('href', '/r/r1')
    const primeira = screen.getByRole('heading', { level: 2, name: 'Onde você comeu?' })
    expect(alerta.compareDocumentPosition(primeira) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await userEvent.type(comentario(), ' Conferi.')
    expect(screen.getByRole('alert')).toBe(alerta)
  })

  it('keeps the link on the restaurant of that publication after the person changes it', async () => {
    guardar({ semConfirmacao: 'r1' })
    await abrir()
    const link = () => within(screen.getByRole('alert')).getByRole('link', { name: 'Abrir a página do restaurante em outra aba' })

    await userEvent.click(screen.getByRole('button', { name: 'Trocar' }))
    expect(link()).toHaveAttribute('href', '/r/r1')
    await escolher(/Forno de Pedra/)

    expect(link()).toHaveAttribute('href', '/r/r1')
    cleanup()
    await abrir()
    expect(screen.getByText('Forno de Pedra')).toBeInTheDocument()
    expect(link()).toHaveAttribute('href', '/r/r1')
  })

  it.each([
    ['is erased when the late answer says it was published', 201, undefined],
    ['loses the warning when the late answer refuses it', 401, null],
    ['keeps the warning when the late answer says nothing', 503, 'r1'],
  ])('%s', async (_nome, status, marca) => {
    const { responder } = await perderOLoginEnviando()
    expect(guardado()).toMatchObject({ semConfirmacao: 'r1' })

    await responder(status)

    if (marca === undefined) {
      expect(guardado()).toBeNull()
    } else {
      expect(guardado()).toMatchObject({ comentario: 'Enviando.', semConfirmacao: marca })
    }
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

  it('shows no warning on a reload after the server refused the visit', async () => {
    aoChamar('POST', '/api/visits', { status: 429, body: {} })
    await abrir()
    await escolher()
    await userEvent.type(comentario(), 'Limite.')
    await publicar()
    expect(await screen.findByRole('alert')).toHaveTextContent('limite')
    cleanup()

    await abrir()

    expect(comentario()).toHaveValue('Limite.')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })
})

describe('a late write', () => {
  it('does not bring back a draft that was closed', () => {
    const conteudo = { restaurante: null, estrelas: 4, pratos: [], comentario: 'Tarde demais.' }
    const atual = { ...conteudo, id: 'encerrado', entrada: 'x', semConfirmacao: null }
    gravarRascunho('usuario-1', atual, true)

    encerrarRascunho('encerrado')
    gravarRascunho('usuario-1', atual, true)

    expect(guardado()).toBeNull()
  })
})

describe('publishing without changing anything', () => {
  const intacto = (troca: Record<string, unknown> = {}) =>
    rascunho({ estrelas: 4, pratos: [{ nome: '', nota: '' }], comentario: '', semConfirmacao: 'r1', preenchido: false, ...troca })
  const guardarIntacto = (troca?: Record<string, unknown>) => window.localStorage.setItem(chave, JSON.stringify(intacto(troca)))

  async function sair() {
    await userEvent.click(linkInicio())
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))
  }

  it('saves the draft with the mark before the request leaves', async () => {
    let noEnvio: unknown
    aoChamar('POST', '/api/visits', () => {
      noEnvio = guardado()
      return { status: 201, body: { id: 'v1' } }
    })
    await abrir(daCantina)
    expect(guardado()).toBeNull()

    await publicar()

    await waitFor(() => expect(noEnvio).toMatchObject({ restaurante: { id: 'r1' }, semConfirmacao: 'r1' }))
  })

  it.each([
    ['erases it on success', 201, false],
    ['erases it on a sure refusal', 429, false],
    ['keeps it when nothing is known', 503, true],
  ])('%s', async (_nome, status, fica) => {
    const responder = segurarEnvio()
    await abrir(daCantina)
    await publicar()

    await responder(status)

    expect(guardado() !== null).toBe(fica)
  })

  it('does not ask before leaving after a sure refusal', async () => {
    aoChamar('POST', '/api/visits', { status: 429, body: {} })
    const { router } = await abrir(daCantina)
    await publicar()
    await screen.findByRole('alert')

    await userEvent.click(linkInicio())

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('erases it on a refusal that arrives after the screen is gone', async () => {
    const responder = segurarEnvio()
    const { router } = await abrir(daCantina)
    await publicar()
    act(() => mudarSessao(null))
    await waitFor(() => expect(router.state.location.pathname).toBe('/entrar'))
    expect(guardado()).toMatchObject({ semConfirmacao: 'r1' })

    await responder(401)

    expect(guardado()).toBeNull()
  })

  it('keeps what was typed while sending when the visit is refused', async () => {
    const responder = segurarEnvio()
    await abrir(daCantina)
    await publicar()
    await userEvent.type(comentario(), 'Digitado no envio.')

    await responder(429)

    expect(guardado()).toMatchObject({ comentario: 'Digitado no envio.', semConfirmacao: null })
  })

  it('saves it again on a second try that gets no answer', async () => {
    aoChamar('POST', '/api/visits', { status: 429, body: {} })
    await abrir(daCantina)
    await publicar()
    await screen.findByRole('alert')
    const responder = segurarEnvio()

    await publicar()
    await responder(503)

    expect(guardado()).toMatchObject({ semConfirmacao: 'r1' })
  })

  it('brings it back with the two warnings, even with nothing filled, and keeps it', async () => {
    guardarIntacto()

    await abrir(daCantina)

    expect(screen.getByText(recuperamos, { selector: '[aria-hidden]' })).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(incerto)
    expect(guardado()).toMatchObject({ id: idAntigo, semConfirmacao: 'r1' })
  })

  it('gives the new choice to who comes from another restaurant', async () => {
    guardarIntacto()

    await abrir(doForno)

    expect(screen.getByText('Forno de Pedra')).toBeInTheDocument()
    expect(screen.queryByText(recuperamos)).not.toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(guardado()).toMatchObject({ id: idAntigo })
  })

  it('counts as filled while marked: it asks before leaving, and "Sair" erases', async () => {
    guardarIntacto()
    const { router } = await abrir(daCantina)

    await sair()

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    expect(guardado()).toBeNull()
  })

})
