import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, api, limparApi, type Chamada } from '@/test/apiMock'
import { perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const palmas = { id: 1721000, name: 'Palmas', state: 'TO' }
const pizza = { id: 10, slug: 'pizza', name: 'Pizza' }
const cozinhas = [pizza, { id: 2, slug: 'peixes', name: 'Peixes' }]
const admin = { ...perfilDaAna, admin: true }

function candidato(numero: number, extra: Record<string, unknown> = {}) {
  return {
    id: `c${numero}`,
    source: 'overture',
    sourceId: `s${numero}`,
    name: `Local ${numero}`,
    address: `Quadra ${numero} Sul`,
    neighborhood: 'Plano Diretor Sul',
    postalCode: '77001000',
    city: palmas,
    cuisine: pizza,
    lat: -10.1,
    lng: -48.3,
    confidence: 0.9,
    status: 'pending',
    warnings: [],
    ...extra,
  }
}

function itemDeImportacao(numero: number) {
  return { source: 'overture', sourceId: `s${numero}`, name: `Local ${numero}`, cityId: 1721000, cuisineId: 10, lat: -10.1, lng: -48.3, confidence: 0.9 }
}

function arquivo(quantidade: number) {
  const items = Array.from({ length: quantidade }, (_, indice) => itemDeImportacao(indice + 1))
  return { release: '2026-12-16.0', geradoEm: '2026-12-29T10:00:00Z', items }
}

async function enviarArquivo(conteudo: unknown) {
  const entrada = document.querySelector<HTMLInputElement>('input[type=file]')
  if (!entrada) {
    throw new Error('Campo de arquivo ausente')
  }
  await userEvent.upload(entrada, new File([typeof conteudo === 'string' ? conteudo : JSON.stringify(conteudo)], 'locais.json', { type: 'application/json' }))
}

function paginaDeCandidatos(itens: unknown[], pagina = 0, totalPaginas = 1) {
  return { status: 200, body: { items: itens, page: pagina, size: 20, totalItems: itens.length, totalPages: totalPaginas } }
}

const lotes: Record<string, ReturnType<typeof candidato>[]> = {}

async function abrirLocais(caminho = '/equipe/locais') {
  const resultado = renderRota(caminho)
  await screen.findByRole('heading', { level: 1, name: 'Locais importados' })
  await screen.findByRole('group', { name: 'Situação' })
  return resultado
}

function cartaoDaImportacao() {
  return screen.getByRole('heading', { name: 'Importação concluída' }).closest('section') as HTMLElement
}

async function botaoCorrigirDo(nome: string) {
  const titulo = await screen.findByRole('heading', { level: 3, name: nome })
  return within(titulo.closest('li') as HTMLElement).getByRole('button', { name: /Corrigir/ })
}

const selecionar = async (nome: string) => userEvent.click(screen.getByRole('checkbox', { name: `Selecionar ${nome}` }))

beforeEach(() => {
  limparApi()
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', { status: 200, body: admin })
  aoChamar('GET', '/api/cuisines', { status: 200, body: { items: cozinhas } })
  aoChamar('GET', '/api/admin/restaurant-candidates', ({ params }: Chamada) => {
    const situacao = String(params?.query?.status ?? 'pending')
    return paginaDeCandidatos(lotes[situacao] ?? [])
  })
  lotes.pending = [candidato(1), candidato(2)]
  lotes.approved = []
  lotes.discarded = []
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('importar arquivo', () => {
  it('refuses a file that is not an import file and sends nothing', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates', { status: 200, body: { received: 0, created: 0, ignored: 0 } })
    await abrirLocais()

    await enviarArquivo('{"outro":true}')

    expect(await screen.findByRole('alert')).toHaveTextContent('Este arquivo não está no formato de importação de locais')
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('refuses an empty file and a file that is not JSON, sending nothing', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates', { status: 200, body: { received: 0, created: 0, ignored: 0 } })
    await abrirLocais()

    await enviarArquivo('   ')
    expect(await screen.findByRole('alert')).toHaveTextContent('O arquivo está vazio')
    await enviarArquivo('<html>')
    expect(await screen.findByRole('alert')).toHaveTextContent('não é um JSON válido')
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('sends the items in batches of 25 and shows the totals at the end', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates', ({ body }: Chamada) => {
      const itens = (body as { items: unknown[] }).items
      return { status: 200, body: { received: itens.length, created: itens.length - 2, ignored: 2 } }
    })
    await abrirLocais()

    await enviarArquivo(arquivo(30))

    expect(await screen.findByText('Importação concluída')).toBeInTheDocument()
    expect(api.POST).toHaveBeenCalledTimes(2)
    const tamanhos = api.POST.mock.calls.map(([, chamada]) => ((chamada?.body as { items?: unknown[] } | undefined)?.items ?? []).length)
    expect(tamanhos).toEqual([25, 5])
    expect(cartaoDaImportacao()).toHaveTextContent('30 recebidos · 26 criados · 4 já existiam.')
  })

  it('stops between batches with "Parar" and goes on from the next batch with "Continuar"', async () => {
    let liberar: (() => void) | undefined
    aoChamar('POST', '/api/admin/restaurant-candidates', async ({ body }: Chamada) => {
      const itens = (body as { items: unknown[] }).items
      if (api.POST.mock.calls.length === 1) {
        await new Promise<void>((resolver) => (liberar = resolver))
      }
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()

    await enviarArquivo(arquivo(30))
    await userEvent.click(await screen.findByRole('button', { name: 'Parar' }))
    await act(async () => liberar?.())

    expect(await screen.findByText('Importação parada')).toBeInTheDocument()
    expect(api.POST).toHaveBeenCalledTimes(1)
    await userEvent.click(screen.getByRole('button', { name: 'Continuar' }))

    expect(await screen.findByText('Importação concluída')).toBeInTheDocument()
    expect(api.POST).toHaveBeenCalledTimes(2)
  })

  it('keeps the totals when a batch fails, shows the reason and goes on from that batch with "Continuar"', async () => {
    let falhar = true
    aoChamar('POST', '/api/admin/restaurant-candidates', ({ body }: Chamada) => {
      const itens = (body as { items: unknown[] }).items
      if (api.POST.mock.calls.length === 2 && falhar) {
        return { status: 422, body: { title: 'Erro', status: 422, detail: 'Cidade não encontrada' } }
      }
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()

    await enviarArquivo(arquivo(30))

    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('A importação parou')
    expect(alerta).toHaveTextContent('Cidade não encontrada')
    expect(alerta).toHaveTextContent('25 de 30 enviados até aqui')
    falhar = false
    await userEvent.click(within(alerta).getByRole('button', { name: 'Continuar' }))

    expect(await screen.findByText('Importação concluída')).toBeInTheDocument()
    expect(api.POST).toHaveBeenCalledTimes(3)
    expect(cartaoDaImportacao()).toHaveTextContent('30 recebidos · 30 criados')
  })

  it('waits when the API says the limit was reached, tells it on screen and goes on by itself', async () => {
    const pendentes: Array<() => void> = []
    const timerOriginal = window.setTimeout.bind(window)
    vi.spyOn(window, 'setTimeout').mockImplementation(((manipulador: () => void, atraso?: number) => {
      if ((atraso ?? 0) >= 1000) {
        pendentes.push(manipulador)
        return 1
      }
      return timerOriginal(manipulador, atraso)
    }) as typeof window.setTimeout)
    let primeiro = true
    aoChamar('POST', '/api/admin/restaurant-candidates', ({ body }: Chamada) => {
      const itens = (body as { items: unknown[] }).items
      if (primeiro) {
        primeiro = false
        return { status: 429, body: { title: 'Erro', status: 429, detail: 'Limite de requisições atingido' } }
      }
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()

    await enviarArquivo(arquivo(3))

    expect(await screen.findByText(/Muitos envios em pouco tempo/)).toBeInTheDocument()
    expect(api.POST).toHaveBeenCalledTimes(1)
    await act(async () => pendentes.splice(0).forEach((manipulador) => manipulador()))

    expect(await screen.findByText('Importação concluída')).toBeInTheDocument()
    expect(api.POST).toHaveBeenCalledTimes(2)
  })

  it('asks before leaving while sending, and stays on the page when the person keeps importing', async () => {
    let liberar: (() => void) | undefined
    aoChamar('POST', '/api/admin/restaurant-candidates', async ({ body }: Chamada) => {
      await new Promise<void>((resolver) => (liberar = resolver))
      const itens = (body as { items: unknown[] }).items
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    const { router } = await abrirLocais()

    await enviarArquivo(arquivo(3))
    await screen.findByRole('button', { name: 'Parar' })
    act(() => void router.navigate('/perfil'))

    expect(await screen.findByRole('heading', { name: 'Sair agora?' })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Continuar importando' }))
    expect(router.state.location.pathname).toBe('/equipe/locais')

    act(() => void router.navigate('/perfil'))
    await userEvent.click(await screen.findByRole('button', { name: 'Sair' }))
    await act(async () => liberar?.())

    await waitFor(() => expect(router.state.location.pathname).toBe('/perfil'))
  })
})

describe('lista', () => {
  it('shows pending items by default and asks the API for the filters kept in the address', async () => {
    const { router } = await abrirLocais()

    expect(await screen.findByRole('checkbox', { name: 'Selecionar Local 1' })).toBeInTheDocument()
    expect(api.GET).toHaveBeenCalledWith('/api/admin/restaurant-candidates', expect.objectContaining({ params: expect.objectContaining({ query: expect.objectContaining({ status: 'pending', size: 20, page: 0 }) }) }))

    await userEvent.click(screen.getByRole('button', { name: 'Sem bairro' }))
    await userEvent.click(screen.getByRole('button', { name: 'Sem CEP' }))

    await waitFor(() => expect(router.state.location.search).toContain('semBairro=1'))
    expect(router.state.location.search).toContain('semCep=1')
    await waitFor(() =>
      expect(api.GET).toHaveBeenLastCalledWith(
        '/api/admin/restaurant-candidates',
        expect.objectContaining({ params: expect.objectContaining({ query: expect.objectContaining({ missingNeighborhood: true, missingPostalCode: true }) }) }),
      ),
    )
  })

  it('loads the next page of 20 with "Mostrar mais"', async () => {
    aoChamar('GET', '/api/admin/restaurant-candidates', ({ params }: Chamada) => {
      const pagina = Number(params?.query?.page ?? 0)
      return paginaDeCandidatos(pagina === 0 ? [candidato(1)] : [candidato(2)], pagina, 2)
    })
    await abrirLocais()

    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))

    expect(await screen.findByRole('checkbox', { name: 'Selecionar Local 2' })).toBeInTheDocument()
  })

  it('does not select more than 50 and says so', async () => {
    lotes.pending = Array.from({ length: 51 }, (_, indice) => candidato(indice + 1))
    await abrirLocais()
    await screen.findByRole('checkbox', { name: 'Selecionar Local 1' })

    await userEvent.click(screen.getByRole('button', { name: 'Selecionar os 50 da lista' }))

    expect(await screen.findByText('Limite de 50 locais.')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox', { checked: true })).toHaveLength(50)
    expect(screen.getByRole('checkbox', { name: 'Selecionar Local 51' })).toHaveAttribute('aria-checked', 'false')
  })

  it('clears the selection when a filter changes', async () => {
    await abrirLocais()
    await selecionar('Local 1')
    expect(screen.getByRole('region', { name: 'Ações da seleção' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Sem bairro' }))

    await waitFor(() => expect(screen.queryByRole('region', { name: 'Ações da seleção' })).not.toBeInTheDocument())
  })

  it('shows approved items without any selection', async () => {
    lotes.approved = [candidato(7, { status: 'approved', restaurantId: 'r7' })]
    await abrirLocais()

    await userEvent.click(screen.getByRole('button', { name: 'Aprovados' }))

    expect(await screen.findByRole('heading', { level: 3, name: 'Local 7' })).toBeInTheDocument()
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument()
  })

  it('tells what the item still lacks and shows each warning in its own words', async () => {
    lotes.pending = [candidato(1, { neighborhood: '', postalCode: '', warnings: ['same_name_in_city', 'same_name_candidate'] })]
    await abrirLocais()

    const item = (await screen.findByRole('heading', { level: 3, name: 'Local 1' })).closest('li') as HTMLElement
    expect(within(item).getByText('Faltam o bairro e o CEP.')).toBeInTheDocument()
    expect(within(item).getByText('Já existe um restaurante com este nome na cidade.')).toBeInTheDocument()
    expect(within(item).getByText('Outro local pendente tem este mesmo nome na cidade.')).toBeInTheDocument()
  })
})

describe('aprovar, descartar e restaurar', () => {
  it('approves the selection, reports how many worked and the reason for each failed item', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 200, body: { done: 1, failures: [{ id: 'c2', reason: 'duplicate' }] } })
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')

    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))

    expect(api.POST).toHaveBeenCalledWith('/api/admin/restaurant-candidates/approve', { body: { ids: ['c1', 'c2'] } })
    expect(await screen.findByText('1 aprovado, 1 não.')).toBeInTheDocument()
    expect(screen.getByText('Já existe um restaurante com este nome e endereço na cidade.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Descartar' })).toBeInTheDocument()
  })

  it('offers "Corrigir" for an item missing data, and opens its correction', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 200, body: { done: 0, failures: [{ id: 'c1', reason: 'missing_data', missingFields: ['address'] }] } })
    await abrirLocais()
    await selecionar('Local 1')

    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    await userEvent.click(await screen.findByRole('button', { name: /^Corrigir( vários)?$/ }))

    expect(await screen.findByRole('heading', { name: 'Corrigir local' })).toBeInTheDocument()
  })

  it('discards and restores the selection', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/discard', { status: 200, body: { done: 1 } })
    aoChamar('POST', '/api/admin/restaurant-candidates/restore', { status: 200, body: { done: 1 } })
    lotes.discarded = [candidato(9, { status: 'discarded' })]
    await abrirLocais()
    await selecionar('Local 1')

    await userEvent.click(screen.getByRole('button', { name: 'Descartar' }))
    expect(api.POST).toHaveBeenCalledWith('/api/admin/restaurant-candidates/discard', { body: { ids: ['c1'] } })

    await userEvent.click(screen.getByRole('button', { name: 'Descartados' }))
    await selecionar('Local 9')
    await userEvent.click(screen.getByRole('button', { name: 'Restaurar' }))
    expect(api.POST).toHaveBeenCalledWith('/api/admin/restaurant-candidates/restore', { body: { ids: ['c9'] } })
  })
})

describe('corrigir', () => {
  it('correct several: a field left empty changes nothing, and with nothing filled it sends nothing', async () => {
    aoChamar('PATCH', '/api/admin/restaurant-candidates', { status: 200, body: { done: 2, failures: [] } })
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')

    await userEvent.click(screen.getByRole('button', { name: /^Corrigir( vários)?$/ }))
    await userEvent.click(await screen.findByRole('button', { name: 'Salvar nos 2' }))

    expect(await screen.findByText('Preencha o bairro ou o tipo de comida para salvar.')).toBeInTheDocument()
    expect(api.PATCH).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Bairro'), 'Graciosa')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar nos 2' }))

    await waitFor(() => expect(api.PATCH).toHaveBeenCalledWith('/api/admin/restaurant-candidates', { body: { ids: ['c1', 'c2'], neighborhood: 'Graciosa' } }))
  })

  it('correct one: sends only what changed, and refuses to clear a field that already had a value', async () => {
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', { status: 200, body: candidato(1, { name: 'Local um' }) })
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })

    await userEvent.clear(screen.getByLabelText('Endereço'))
    await userEvent.clear(screen.getByLabelText('Nome'))
    await userEvent.type(screen.getByLabelText('Nome'), 'Local um')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Não dá para apagar. Escreva o novo valor.')).toBeInTheDocument()
    expect(api.PATCH).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('Endereço'), 'Quadra 1 Sul')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(api.PATCH).toHaveBeenCalledWith('/api/admin/restaurant-candidates/{id}', { params: { path: { id: 'c1' } }, body: { name: 'Local um' } }))
  })

  it('correct one: a 409 says the item is no longer pending and refreshes the list', async () => {
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', { status: 409, body: { title: 'Conflito', status: 409, detail: 'Já não está pendente' } })
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })

    await userEvent.type(screen.getByLabelText('Bairro'), ' Norte')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Este local já não está pendente. Atualize a lista.')).toBeInTheDocument()
    expect(api.PATCH).toHaveBeenCalledWith('/api/admin/restaurant-candidates/{id}', { params: { path: { id: 'c1' } }, body: { neighborhood: 'Plano Diretor Sul Norte' } })
  })
})

describe('acesso e entrada', () => {
  it('shows not found to someone who is not admin', async () => {
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
    renderRota('/equipe/locais')

    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
  })

  it('links the page from the profile, next to Restaurantes', async () => {
    renderRota('/perfil')

    const link = await screen.findByRole('link', { name: 'Locais importados' })
    expect(link).toHaveAttribute('href', '/equipe/locais')
    expect(screen.getByRole('link', { name: 'Restaurantes' })).toHaveAttribute('href', '/equipe/restaurantes')
  })
})

describe('regras de correção (revisão)', () => {
  it('starts the batch correction empty every time it opens', async () => {
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')

    await userEvent.click(screen.getByRole('button', { name: /^Corrigir( vários)?$/ }))
    await userEvent.type(screen.getByLabelText('Bairro'), 'Centro')
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Corrigir 2 locais' })).not.toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: /^Corrigir( vários)?$/ }))
    expect(screen.getByLabelText('Bairro')).toHaveValue('')
  })

  it('shows the title "Corrigir vários" for one local too, with the singular text, without "vale para os 1"', async () => {
    await abrirLocais()
    await selecionar('Local 1')

    await userEvent.click(screen.getByRole('button', { name: 'Corrigir' }))

    expect(await screen.findByRole('heading', { name: 'Corrigir vários' })).toBeInTheDocument()
    expect(screen.getByText('O que você preencher vale para este local.', { exact: false })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeInTheDocument()
  })

  it('sends the batch correction when Enter is pressed in the form', async () => {
    aoChamar('PATCH', '/api/admin/restaurant-candidates', { status: 200, body: { done: 2, failures: [] } })
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    await userEvent.click(screen.getByRole('button', { name: /^Corrigir( vários)?$/ }))

    await userEvent.type(screen.getByLabelText('Bairro'), 'Graciosa{Enter}')

    await waitFor(() => expect(api.PATCH).toHaveBeenCalledWith('/api/admin/restaurant-candidates', { body: { ids: ['c1', 'c2'], neighborhood: 'Graciosa' } }))
  })

  it('refuses a candidate without name and points focus to the name, sending nothing', async () => {
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })

    await userEvent.clear(screen.getByLabelText('Nome'))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Digite o nome do restaurante.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nome')).toHaveFocus()
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('refuses a candidate without city and sends nothing', async () => {
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })

    await userEvent.click(screen.getByRole('button', { name: 'Limpar cidade' }))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Escolha uma cidade da lista.')).toBeInTheDocument()
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('refuses a candidate without type of food and sends nothing', async () => {
    lotes.pending = [candidato(1, { cuisine: null })]
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Escolha o tipo de comida.')).toBeInTheDocument()
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('refuses an empty latitude and sends nothing', async () => {
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })

    await userEvent.clear(screen.getByLabelText('Latitude'))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Digite um número de -90 a 90.')).toBeInTheDocument()
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('refuses to clear a CEP that already had a value', async () => {
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })

    await userEvent.clear(screen.getByLabelText('CEP'))
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Não dá para apagar. Escreva o novo valor.')).toBeInTheDocument()
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('keeps the dialog open on a 404 with the message near the buttons, without "Salvar", and refreshes the list when closed', async () => {
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', { status: 404, body: { title: 'Não encontrado', status: 404, detail: 'x' } })
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })
    const antes = api.GET.mock.calls.length

    await userEvent.type(screen.getByLabelText('Bairro'), ' Norte')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    const aviso = await screen.findByRole('alert')
    expect(aviso).toHaveTextContent('Este local não existe mais. Atualize a lista.')
    const dialogo = screen.getByRole('alertdialog')
    expect(within(dialogo).queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument()
    expect(within(dialogo).getByRole('button', { name: 'Fechar' })).toBeInTheDocument()
    expect(api.GET.mock.calls.length).toBeGreaterThan(antes)

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }))
    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Corrigir local' })).not.toBeInTheDocument())
  })

  it('takes a corrected failure off the result card, and the title count follows the list', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 200, body: { done: 1, failures: [{ id: 'c1', reason: 'missing_data', missingFields: ['address'] }] } })
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', { status: 200, body: candidato(1) })
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    expect(await screen.findByText('1 aprovado, 1 não.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: /^Corrigir( vários)?$/ }))
    await screen.findByRole('heading', { name: 'Corrigir local' })
    await userEvent.type(screen.getByLabelText('Endereço'), 'Quadra 9 Sul')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(screen.queryByText('Falta o endereço.')).not.toBeInTheDocument())
    expect(screen.getByRole('heading', { name: '1 aprovado.' })).toBeInTheDocument()
  })

  it('a selected local that leaves the list stops being counted', async () => {
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', ({ body }: Chamada) => {
      lotes.pending = [candidato(2)]
      return { status: 200, body: candidato(1, body as Record<string, unknown>) }
    })
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    expect(screen.getByText('2 selecionados')).toBeInTheDocument()

    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })
    await userEvent.type(screen.getByLabelText('Bairro'), ' Norte')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('1 selecionado')).toBeInTheDocument()
  })

  it('shows the real count on the select-all button and changes to "Limpar seleção" when there is a selection', async () => {
    lotes.pending = Array.from({ length: 2 }, (_, indice) => candidato(indice + 1))
    await abrirLocais()

    const botao = await screen.findByRole('button', { name: 'Selecionar os 2 da lista' })
    await userEvent.click(botao)

    expect(await screen.findByRole('button', { name: 'Limpar seleção' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Selecionar os 2 da lista' })).not.toBeInTheDocument()
  })

  it('shows the missing-field reason in the singular on the result card', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 200, body: { done: 0, failures: [{ id: 'c1', reason: 'missing_data', missingFields: ['neighborhood'] }] } })
    await abrirLocais()
    await selecionar('Local 1')

    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))

    expect(await screen.findByText('Falta o bairro.')).toBeInTheDocument()
    expect(screen.getByText('0 aprovados, 1 não.')).toBeInTheDocument()
    expect(document.querySelector('.lucide-circle-check')).toBeNull()
  })

  it('does not show the missing address, CEP or neighborhood as text on the detail lines', async () => {
    lotes.pending = [candidato(1, { address: null, neighborhood: null, postalCode: null })]
    await abrirLocais()

    const item = (await screen.findByRole('heading', { level: 3, name: 'Local 1' })).closest('li') as HTMLElement
    expect(within(item).queryByText('Sem endereço', { exact: false })).not.toBeInTheDocument()
    expect(within(item).queryByText('Sem CEP', { exact: false })).not.toBeInTheDocument()
    expect(within(item).queryByText('Sem bairro', { exact: false })).not.toBeInTheDocument()
    expect(within(item).getByText('Faltam o endereço, o bairro e o CEP.').closest('p')).toHaveClass('bg-accent')
  })

  it('shows the CEP formatted with the hyphen', async () => {
    await abrirLocais()

    const item = (await screen.findByRole('heading', { level: 3, name: 'Local 1' })).closest('li') as HTMLElement
    expect(within(item).getByText('Quadra 1 Sul, CEP 77001-000')).toBeInTheDocument()
  })

  it('refreshes the list after a stopped import that already sent a batch', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates', ({ body }: Chamada) => {
      const itens = (body as { items: unknown[] }).items
      if (api.POST.mock.calls.length === 2) {
        return { status: 422, body: { title: 'Erro', status: 422, detail: 'Cidade não encontrada' } }
      }
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()
    const antes = api.GET.mock.calls.length

    await enviarArquivo(arquivo(30))
    expect(await screen.findByRole('alert')).toHaveTextContent('A importação parou')

    await waitFor(() => expect(api.GET.mock.calls.length).toBeGreaterThan(antes))
  })
})

describe('revisão do QA (rodada 1)', () => {
  it('lets a food type be chosen inside the batch correction, and Esc closes only the list', async () => {
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    await userEvent.click(screen.getByRole('button', { name: /^Corrigir( vários)?$/ }))

    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Peixes' }))
    expect(screen.getByRole('combobox', { name: 'Tipo de comida' })).toHaveTextContent('Peixes')
    expect(screen.getByRole('heading', { name: 'Corrigir vários' })).toBeInTheDocument()

    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))
    await screen.findByRole('listbox')
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(screen.getByRole('heading', { name: 'Corrigir vários' })).toBeInTheDocument()
  })

  it('lets a food type be chosen with the keyboard in the single correction', async () => {
    lotes.pending = [candidato(1, { cuisine: null })]
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })

    screen.getByRole('combobox', { name: 'Tipo de comida' }).focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{ArrowDown}{Enter}')

    expect(screen.getByRole('combobox', { name: 'Tipo de comida' })).toHaveTextContent('Peixes')
    expect(screen.getByRole('heading', { name: 'Corrigir local' })).toBeInTheDocument()
  })

  it('clears the selection when a filter changes and does not bring it back when the filter returns', async () => {
    await abrirLocais()
    await selecionar('Local 1')
    await userEvent.click(screen.getByRole('button', { name: 'Sem bairro' }))
    await waitFor(() => expect(screen.queryByRole('region', { name: 'Ações da seleção' })).not.toBeInTheDocument())

    await userEvent.click(screen.getByRole('button', { name: 'Sem bairro' }))

    await screen.findByRole('checkbox', { name: 'Selecionar Local 1' })
    expect(screen.queryByRole('region', { name: 'Ações da seleção' })).not.toBeInTheDocument()
  })

  it('stops at once when the batch in flight answers 429 after Parar was pressed', async () => {
    let liberar: (() => void) | undefined
    aoChamar('POST', '/api/admin/restaurant-candidates', async () => {
      await new Promise<void>((resolver) => (liberar = resolver))
      return { status: 429, body: { title: 'Erro', status: 429, detail: 'Limite' } }
    })
    await abrirLocais()

    await enviarArquivo(arquivo(30))
    await userEvent.click(await screen.findByRole('button', { name: 'Parar' }))
    await act(async () => liberar?.())

    expect(await screen.findByText('Importação parada', undefined, { timeout: 1000 })).toBeInTheDocument()
    expect(api.POST).toHaveBeenCalledTimes(1)
  })

  it('keeps a failure on the card, with what is still missing, when the correction leaves data missing', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', {
      status: 200,
      body: { done: 0, failures: [{ id: 'c1', reason: 'missing_data', missingFields: ['address', 'neighborhood'] }] },
    })
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', { status: 200, body: candidato(1, { address: null, neighborhood: 'Centro' }) })
    await abrirLocais()
    await selecionar('Local 1')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    expect(await screen.findByText('Faltam o endereço e o bairro.')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Corrigir' }))
    await screen.findByRole('heading', { name: 'Corrigir local' })
    await userEvent.clear(screen.getByLabelText('Bairro'))
    await userEvent.type(screen.getByLabelText('Bairro'), 'Centro')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Falta o endereço.')).toBeInTheDocument()
    expect(screen.queryByText('Faltam o endereço e o bairro.')).not.toBeInTheDocument()
  })

  it('keeps the failure when the correction changed nothing', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', {
      status: 200,
      body: { done: 0, failures: [{ id: 'c1', reason: 'missing_data', missingFields: ['address'] }] },
    })
    await abrirLocais()
    await selecionar('Local 1')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    await screen.findByText('Falta o endereço.')

    await userEvent.click(screen.getByRole('button', { name: 'Corrigir' }))
    await screen.findByRole('heading', { name: 'Corrigir local' })
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Corrigir local' })).not.toBeInTheDocument())
    expect(screen.getByText('Falta o endereço.')).toBeInTheDocument()
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('shows the reason when discarding from the result card fails', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 200, body: { done: 1, failures: [{ id: 'c2', reason: 'duplicate' }] } })
    aoChamar('POST', '/api/admin/restaurant-candidates/discard', { status: 200, body: { done: 0, failures: [{ id: 'c2', reason: 'invalid_status' }] } })
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Descartar' }))

    expect(await screen.findByText('Este local já não está na situação necessária. Atualize a lista.')).toBeInTheDocument()
  })

  it('does not take the focus when an import finishes while the person is elsewhere', async () => {
    let liberar: (() => void) | undefined
    aoChamar('POST', '/api/admin/restaurant-candidates', async ({ body }: Chamada) => {
      await new Promise<void>((resolver) => (liberar = resolver))
      const itens = (body as { items: unknown[] }).items
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()
    await enviarArquivo(arquivo(3))
    await screen.findByRole('button', { name: 'Parar' })
    const busca = screen.getByRole('searchbox')
    await userEvent.click(busca)

    await act(async () => liberar?.())
    await screen.findByRole('heading', { name: 'Importação concluída' })

    expect(busca).toHaveFocus()
  })

  it('shows the action error and the limit of 50 next to the selection bar', async () => {
    lotes.pending = Array.from({ length: 51 }, (_, indice) => candidato(indice + 1))
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 500, body: { title: 'Erro', status: 500, detail: 'x' } })
    await abrirLocais()
    await screen.findByRole('checkbox', { name: 'Selecionar Local 1' })
    await userEvent.click(screen.getByRole('button', { name: 'Selecionar os 50 da lista' }))
    await userEvent.click(screen.getByRole('checkbox', { name: 'Selecionar Local 51' }))

    const regiao = screen.getByRole('region', { name: 'Ações da seleção' })
    expect(within(regiao).getByText('Limite de 50 locais.')).toBeInTheDocument()

    await userEvent.click(within(regiao).getByRole('button', { name: 'Aprovar' }))
    expect(await within(regiao).findByRole('alert')).toHaveTextContent('Algo deu errado')
  })

  it('takes the focus into the correction dialog at the name field, at the top', async () => {
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })

    await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveFocus())
  })

  it('closes "Sair agora?" by itself when the import ends', async () => {
    let liberar: (() => void) | undefined
    aoChamar('POST', '/api/admin/restaurant-candidates', async ({ body }: Chamada) => {
      await new Promise<void>((resolver) => (liberar = resolver))
      const itens = (body as { items: unknown[] }).items
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    const { router } = await abrirLocais()
    await enviarArquivo(arquivo(3))
    await screen.findByRole('button', { name: 'Parar' })
    act(() => void router.navigate('/perfil'))
    await screen.findByRole('heading', { name: 'Sair agora?' })

    await act(async () => liberar?.())

    await waitFor(() => expect(screen.queryByRole('heading', { name: 'Sair agora?' })).not.toBeInTheDocument())
  })

  it('closes the file error with a button and keeps the list working', async () => {
    await abrirLocais()
    await enviarArquivo('{"outro":true}')
    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('Este arquivo não está no formato')

    await userEvent.click(within(alerta).getByRole('button', { name: 'Fechar aviso' }))

    await waitFor(() => expect(screen.queryByText('Este arquivo não está no formato', { exact: false })).not.toBeInTheDocument())
  })
})

describe('cartão de resultado (rodada 2)', () => {
  it('shows inside the result card that a local is outside the current filters, when Corrigir is pressed on the card', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', {
      status: 200,
      body: { done: 0, failures: [{ id: 'fora', reason: 'missing_data', missingFields: ['address'] }] },
    })
    await abrirLocais()
    await selecionar('Local 1')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    const cartao = (await screen.findByText('0 aprovados, 1 não.')).closest('[role="status"]') as HTMLElement

    await userEvent.click(within(cartao).getByRole('button', { name: 'Corrigir' }))

    expect(await within(cartao).findByRole('alert')).toHaveTextContent('Este local não aparece com os filtros atuais.')
    expect(screen.queryByRole('heading', { name: 'Corrigir local' })).not.toBeInTheDocument()
  })

  it('shows inside the result card the network error of "Descartar"', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 200, body: { done: 1, failures: [{ id: 'c2', reason: 'duplicate' }] } })
    aoChamar('POST', '/api/admin/restaurant-candidates/discard', () => Promise.reject(new TypeError('Failed to fetch')))
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    const cartao = (await screen.findByText('1 aprovado, 1 não.')).closest('[role="status"]') as HTMLElement

    await userEvent.click(within(cartao).getByRole('button', { name: 'Descartar' }))

    expect(await within(cartao).findByRole('alert')).toHaveTextContent('Não foi possível falar com o servidor.')
  })
})

describe('foco, lugar dos erros e tipos (rodada 3 do QA)', () => {
  it('keeps the focus in the search when a failed import is continued and the person types while it runs', async () => {
    let chamadas = 0
    let liberar: (() => void) | undefined
    aoChamar('POST', '/api/admin/restaurant-candidates', async ({ body }: Chamada) => {
      chamadas += 1
      if (chamadas === 1) {
        return { status: 422, body: { title: 'Erro', status: 422, detail: 'Cidade não encontrada' } }
      }
      await new Promise<void>((resolver) => (liberar = resolver))
      const itens = (body as { items: unknown[] }).items
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()
    await enviarArquivo(arquivo(3))
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar' }))
    const busca = screen.getByRole('searchbox')
    await userEvent.click(busca)
    await userEvent.keyboard('abc')

    await act(async () => liberar?.())
    await screen.findByRole('heading', { name: 'Importação concluída' })

    expect(busca).toHaveFocus()
    expect(busca).toHaveValue('abc')
  })

  it('keeps the focus in the search after closing a finished import and starting another one', async () => {
    let liberar: (() => void) | undefined
    let chamadas = 0
    aoChamar('POST', '/api/admin/restaurant-candidates', async ({ body }: Chamada) => {
      chamadas += 1
      if (chamadas === 2) {
        await new Promise<void>((resolver) => (liberar = resolver))
      }
      const itens = (body as { items: unknown[] }).items
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()
    await enviarArquivo(arquivo(2))
    await screen.findByRole('heading', { name: 'Importação concluída' })
    await userEvent.click(screen.getByRole('button', { name: 'Fechar aviso' }))
    await enviarArquivo(arquivo(2))
    await screen.findByRole('button', { name: 'Parar' })
    const busca = screen.getByRole('searchbox')
    await userEvent.click(busca)
    await userEvent.keyboard('xyz')

    await act(async () => liberar?.())
    await screen.findByRole('heading', { name: 'Importação concluída' })

    expect(busca).toHaveFocus()
    expect(busca).toHaveValue('xyz')
  })

  it('keeps the focus in the search when "Parar" is pressed and the person types while the batch is in flight', async () => {
    let liberar: (() => void) | undefined
    aoChamar('POST', '/api/admin/restaurant-candidates', async ({ body }: Chamada) => {
      await new Promise<void>((resolver) => (liberar = resolver))
      const itens = (body as { items: unknown[] }).items
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()
    await enviarArquivo(arquivo(60))
    await userEvent.click(await screen.findByRole('button', { name: 'Parar' }))
    const busca = screen.getByRole('searchbox')
    await userEvent.click(busca)
    await userEvent.keyboard('pqr')

    await act(async () => liberar?.())
    await screen.findByRole('heading', { name: 'Importação parada' })

    expect(busca).toHaveFocus()
  })

  it('moves the focus to the title when the button pressed in the import card disappears and nothing else has the focus', async () => {
    let liberar: (() => void) | undefined
    aoChamar('POST', '/api/admin/restaurant-candidates', async ({ body }: Chamada) => {
      await new Promise<void>((resolver) => (liberar = resolver))
      const itens = (body as { items: unknown[] }).items
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()
    await enviarArquivo(arquivo(60))
    await userEvent.click(await screen.findByRole('button', { name: 'Parar' }))

    await act(async () => liberar?.())

    expect(await screen.findByRole('heading', { name: 'Importação parada' })).toHaveFocus()
  })

  it('brings the focused item above the selection bar when the first item is selected, with the space the bar takes', async () => {
    const rolagem = vi.fn<(opcoes?: ScrollIntoViewOptions) => void>()
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: rolagem })
    vi.stubGlobal(
      'ResizeObserver',
      class {
        quando: () => void
        constructor(quando: () => void) {
          this.quando = quando
        }
        observe(elemento: Element) {
          if (elemento.getAttribute('role') === 'region') {
            this.quando()
          }
        }
        unobserve() {}
        disconnect() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const retangulo = (topo: number, base: number) => ({ top: topo, bottom: base, left: 0, right: 0, width: 0, height: base - topo, x: 0, y: topo, toJSON() {} })
      if (this.getAttribute('role') === 'region' && this.getAttribute('aria-label') === 'Ações da seleção') {
        return retangulo(500, 600)
      }
      if (this.getAttribute('role') === 'checkbox') {
        return retangulo(550, 600)
      }
      return retangulo(0, 0)
    })
    try {
      await abrirLocais()
      await selecionar('Local 1')

      expect(rolagem).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' })
      expect(document.documentElement.style.getPropertyValue('--altura-da-barra')).toBe('100px')
    } finally {
      vi.unstubAllGlobals()
      delete (Element.prototype as Partial<Element>).scrollIntoView
    }
  })

  it('keeps the bar message scrolled into view when a general error comes back from the correction sent with Enter', async () => {
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', { status: 500, body: { title: 'Erro', status: 500, detail: 'x' } })
    const alvos: Element[] = []
    Object.defineProperty(Element.prototype, 'scrollIntoView', {
      configurable: true,
      value: function (this: Element) {
        alvos.push(this)
      },
    })
    try {
      await abrirLocais()
      await userEvent.click(await botaoCorrigirDo('Local 1'))
      const nome = await screen.findByRole('textbox', { name: 'Nome' })
      await userEvent.type(nome, ' Novo')
      await userEvent.keyboard('{Enter}')

      const aviso = await screen.findByRole('alert')
      expect(aviso).toHaveTextContent('Algo deu errado')
      expect(alvos.some((alvo) => alvo.contains(aviso))).toBe(true)
      expect(nome).toHaveFocus()
    } finally {
      Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: () => undefined })
    }
  })

  it('does not open the food type list by itself when the food types arrive in the batch correction', async () => {
    let liberar: (() => void) | undefined
    const pronto = new Promise<void>((resolver) => (liberar = resolver))
    aoChamar('GET', '/api/cuisines', async () => {
      await pronto
      return { status: 200, body: { items: cozinhas } }
    })
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    await userEvent.click(screen.getByRole('button', { name: 'Corrigir' }))
    await screen.findByRole('heading', { name: 'Corrigir vários' })

    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))
    await act(async () => {
      liberar?.()
      await new Promise((resolver) => setTimeout(resolver, 20))
    })

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))
    expect(await screen.findByRole('option', { name: 'Peixes' })).toBeInTheDocument()
  })

  it('does not open the food type filter by itself when the food types arrive', async () => {
    let liberar: (() => void) | undefined
    const pronto = new Promise<void>((resolver) => (liberar = resolver))
    aoChamar('GET', '/api/cuisines', async () => {
      await pronto
      return { status: 200, body: { items: cozinhas } }
    })
    await abrirLocais()
    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))
    await act(async () => {
      liberar?.()
      await new Promise((resolver) => setTimeout(resolver, 20))
    })

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('shows the food type the local already has while the food types load, not a blank field', async () => {
    aoChamar('GET', '/api/cuisines', () => new Promise(() => {}))
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))

    expect(await screen.findByRole('heading', { name: 'Corrigir local' })).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Tipo de comida' })).toHaveTextContent('Pizza')
  })

  it('gives the focus back to "Corrigir" in the bar when "Corrigir vários" is cancelled', async () => {
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    await userEvent.click(screen.getByRole('button', { name: 'Corrigir' }))
    await screen.findByRole('heading', { name: 'Corrigir vários' })

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Corrigir' })).toHaveFocus())
  })

  it('keeps the focus on the header button when "Selecionar os N" becomes "Limpar seleção"', async () => {
    await abrirLocais()

    await userEvent.click(screen.getByRole('button', { name: 'Selecionar os 2 da lista' }))

    expect(screen.getByRole('button', { name: 'Limpar seleção' })).toHaveFocus()
  })

  it('gives the focus back to the last marked item when "Desmarcar todos" empties the selection', async () => {
    await abrirLocais()
    await selecionar('Local 1')

    await userEvent.click(screen.getByRole('button', { name: 'Desmarcar todos' }))

    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Selecionar Local 1' })).toHaveFocus())
  })

  it('takes the bar message off the page when everything is unselected', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 500, body: { title: 'Erro', status: 500, detail: 'x' } })
    await abrirLocais()
    await selecionar('Local 1')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado')

    await userEvent.click(screen.getByRole('button', { name: 'Desmarcar todos' }))

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })

  it('takes the error off the result card when a later "Descartar" works', async () => {
    let tentativas = 0
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 200, body: { done: 1, failures: [{ id: 'c2', reason: 'duplicate' }] } })
    aoChamar('POST', '/api/admin/restaurant-candidates/discard', () => {
      tentativas += 1
      return tentativas === 1 ? Promise.reject(new TypeError('Failed to fetch')) : { status: 200, body: { done: 1, failures: [] } }
    })
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    const cartao = (await screen.findByText('1 aprovado, 1 não.')).closest('[role="status"]') as HTMLElement
    await userEvent.click(within(cartao).getByRole('button', { name: 'Descartar' }))
    expect(await within(cartao).findByRole('alert')).toHaveTextContent('Não foi possível falar com o servidor.')

    await userEvent.click(within(cartao).getByRole('button', { name: 'Descartar' }))

    await waitFor(() => expect(within(cartao).queryByRole('alert')).not.toBeInTheDocument())
  })
})

describe('rolagem da barra, foco e erros (rodada 4 do QA)', () => {
  const observadores = new Set<{ quando: () => void }>()
  const alturas: Record<string, number> = {}
  let rolagem: ReturnType<typeof vi.fn>

  function disparar() {
    observadores.forEach((observador) => observador.quando())
  }

  beforeEach(() => {
    observadores.clear()
    for (const chave of Object.keys(alturas)) delete alturas[chave]
    rolagem = vi.fn()
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: rolagem })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
    vi.stubGlobal(
      'ResizeObserver',
      class {
        quando: () => void
        constructor(quando: () => void) {
          this.quando = quando
          observadores.add(this)
        }
        observe(elemento: Element) {
          if (elemento.getAttribute('role') === 'region') {
            this.quando()
          }
        }
        unobserve() {}
        disconnect() {
          observadores.delete(this)
        }
      },
    )
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const retangulo = (topo: number, base: number) => ({ top: topo, bottom: base, left: 0, right: 0, width: 0, height: base - topo, x: 0, y: topo, toJSON() {} })
      if (this.getAttribute('role') === 'region' && this.getAttribute('aria-label') === 'Ações da seleção') {
        return retangulo(500, 600)
      }
      const rotulo = this.getAttribute('aria-label') ?? ''
      if (this.getAttribute('role') === 'checkbox' && rotulo in alturas) {
        const base = alturas[rotulo] ?? 300
        return retangulo(base - 44, base)
      }
      if (this.getAttribute('role') === 'checkbox') {
        return retangulo(256, 300)
      }
      return retangulo(0, 0)
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: () => undefined })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 })
  })

  it('does not scroll to a marked item that was already out of the window before the bar appeared', async () => {
    alturas['Selecionar Local 1'] = 1200
    await abrirLocais()

    await selecionar('Local 1')
    disparar()

    expect(rolagem).not.toHaveBeenCalled()
  })

  it('scrolls to the marked item when the bar appearing covers it, and it was visible before', async () => {
    alturas['Selecionar Local 2'] = 700
    await abrirLocais()

    await selecionar('Local 2')

    expect(rolagem).toHaveBeenCalledWith({ block: 'nearest', behavior: 'smooth' })
  })

  it('does not scroll when "Selecionar os N" makes the bar appear, because it defines no target', async () => {
    await abrirLocais()

    await userEvent.click(screen.getByRole('button', { name: 'Selecionar os 2 da lista' }))

    expect(rolagem).not.toHaveBeenCalled()
  })

  it('gives the focus back to the last marked item, without moving the page, when "Desmarcar todos" is pressed', async () => {
    const foco = vi.spyOn(HTMLElement.prototype, 'focus')
    await abrirLocais()
    await selecionar('Local 1')
    await selecionar('Local 2')
    foco.mockClear()

    await userEvent.click(screen.getByRole('button', { name: 'Desmarcar todos' }))

    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Selecionar Local 2' })).toHaveFocus())
    expect(foco.mock.calls.some(([opcoes]) => (opcoes as FocusOptions | undefined)?.preventScroll === true)).toBe(true)
  })

  it('moves the focus to the next item when the dialog closes after a 404 and the item is gone', async () => {
    lotes.pending = [candidato(1), candidato(2), candidato(3)]
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', () => {
      lotes.pending = [candidato(1), candidato(3)]
      return { status: 404, body: { title: 'Não encontrado', status: 404, detail: 'x' } }
    })
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 2'))
    await screen.findByRole('heading', { name: 'Corrigir local' })
    await userEvent.type(screen.getByLabelText('Bairro'), ' Norte')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    const dialogo = await screen.findByRole('alertdialog')
    await within(dialogo).findByText('Este local não existe mais. Atualize a lista.')
    await waitFor(() => expect(screen.queryByRole('heading', { level: 3, name: 'Local 2' })).not.toBeInTheDocument())

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }))

    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Selecionar Local 3' })).toHaveFocus())
  })

  it('keeps the "Fechar" button of a 404 in the dialog and moves the focus to it, without "Salvar"', async () => {
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', { status: 404, body: { title: 'Não encontrado', status: 404, detail: 'x' } })
    await abrirLocais()
    await userEvent.click(await botaoCorrigirDo('Local 1'))
    await screen.findByRole('heading', { name: 'Corrigir local' })
    await userEvent.type(screen.getByLabelText('Bairro'), ' Norte')
    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))
    const dialogo = await screen.findByRole('alertdialog')
    await within(dialogo).findByText('Este local não existe mais. Atualize a lista.')

    expect(within(dialogo).queryByRole('button', { name: 'Salvar' })).not.toBeInTheDocument()
    await waitFor(() => expect(within(dialogo).getByRole('button', { name: 'Fechar' })).toHaveFocus())
    expect(rolagem).toHaveBeenCalled()
  })

  it('takes the 404 item off the result card, and keeps the others', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 200, body: { done: 0, failures: [{ id: 'c1', reason: 'missing_data', missingFields: ['address'] }] } })
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', { status: 404, body: { title: 'Não encontrado', status: 404, detail: 'x' } })
    await abrirLocais()
    await selecionar('Local 1')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    const cartao = (await screen.findByText('0 aprovados, 1 não.')).closest('[role="status"]') as HTMLElement
    await userEvent.click(within(cartao).getByRole('button', { name: 'Corrigir' }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.type(within(dialogo).getByLabelText('Bairro'), ' Norte')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    await within(dialogo).findByText('Este local não existe mais. Atualize a lista.')

    await userEvent.click(within(dialogo).getByRole('button', { name: 'Fechar' }))

    await waitFor(() => expect(within(cartao).queryByText('Local 1')).not.toBeInTheDocument())
  })

  it('lets the food type filter open when the food types failed, so the person can clear it', async () => {
    aoChamar('GET', '/api/cuisines', { status: 500, body: { title: 'Erro', status: 500, detail: 'x' } })
    await abrirLocais('/equipe/locais?tipo=10')
    await screen.findByRole('button', { name: 'Tentar de novo' })

    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Todos os tipos' }))

    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
  })

  it('takes the bar error off when the last item is unselected with its own checkbox', async () => {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 500, body: { title: 'Erro', status: 500, detail: 'x' } })
    await abrirLocais()
    await selecionar('Local 1')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado')

    await selecionar('Local 1')

    await waitFor(() => expect(screen.queryByRole('alert')).not.toBeInTheDocument())
  })

  it('moves the focus to "Parar" when "Continuar" is pressed in the import card', async () => {
    let chamadas = 0
    aoChamar('POST', '/api/admin/restaurant-candidates', async ({ body }: Chamada) => {
      chamadas += 1
      if (chamadas === 1) {
        return { status: 422, body: { title: 'Erro', status: 422, detail: 'Cidade não encontrada' } }
      }
      await new Promise<void>(() => undefined)
      const itens = (body as { items: unknown[] }).items
      return { status: 200, body: { received: itens.length, created: itens.length, ignored: 0 } }
    })
    await abrirLocais()
    await enviarArquivo(arquivo(3))
    await userEvent.click(await screen.findByRole('button', { name: 'Continuar' }))

    expect(await screen.findByRole('button', { name: 'Parar' })).toHaveFocus()
  })
})

describe('destino do foco à vista e fora da barra (rodada 5 do QA)', () => {
  const caixas = new Map<Element, { top: number; bottom: number }>()
  const medidaDaBarra = { top: 500, width: 305 }
  let redimensionar: () => void = () => undefined
  let rolagem: ReturnType<typeof vi.fn<(opcoes?: ScrollIntoViewOptions) => void>>

  beforeEach(() => {
    caixas.clear()
    Object.assign(medidaDaBarra, { top: 500, width: 305 })
    rolagem = vi.fn<(opcoes?: ScrollIntoViewOptions) => void>()
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: rolagem })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 })
    vi.stubGlobal(
      'ResizeObserver',
      class {
        quando: () => void
        constructor(quando: () => void) {
          this.quando = quando
        }
        observe(elemento: Element) {
          if (elemento.getAttribute('role') === 'region') {
            redimensionar = this.quando
            this.quando()
          }
        }
        unobserve() {}
        disconnect() {}
      },
    )
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const barra = this.getAttribute('role') === 'region' && this.getAttribute('aria-label') === 'Ações da seleção'
      const { top, bottom } = barra ? { top: medidaDaBarra.top, bottom: 600 } : (caixas.get(this) ?? { top: 100, bottom: 144 })
      const width = barra ? medidaDaBarra.width : 0
      return { top, bottom, left: 0, right: 0, width, height: bottom - top, x: 0, y: top, toJSON() {} }
    })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: () => undefined })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 })
  })

  async function abrirCartaoComFalha() {
    aoChamar('POST', '/api/admin/restaurant-candidates/approve', { status: 200, body: { done: 0, failures: [{ id: 'c1', reason: 'missing_data', missingFields: ['address'] }] } })
    await abrirLocais()
    await selecionar('Local 1')
    await userEvent.click(screen.getByRole('button', { name: 'Aprovar' }))
    return (await screen.findByRole('heading', { name: '0 aprovados, 1 não.' })).closest('[role="status"]') as HTMLElement
  }

  async function corrigirPeloCartaoComResposta(status: number) {
    aoChamar('PATCH', '/api/admin/restaurant-candidates/{id}', { status, body: { title: 'Erro', status, detail: 'x' } })
    const cartao = await abrirCartaoComFalha()
    await userEvent.click(within(cartao).getByRole('button', { name: 'Corrigir' }))
    const dialogo = await screen.findByRole('alertdialog')
    await userEvent.type(within(dialogo).getByLabelText('Bairro'), ' Norte')
    await userEvent.click(within(dialogo).getByRole('button', { name: 'Salvar' }))
    await userEvent.click(await within(dialogo).findByRole('button', { name: 'Fechar' }))
    return cartao
  }

  it('brings "Limpar seleção", which keeps the focus, above the bar that appears over it', async () => {
    await abrirLocais()
    const botao = screen.getByRole('button', { name: 'Selecionar os 2 da lista' })
    caixas.set(botao, { top: 520, bottom: 564 })

    await userEvent.click(botao)

    expect(botao).toHaveFocus()
    expect(rolagem).toHaveBeenCalledWith(expect.objectContaining({ block: 'nearest' }))
  })

  it('does not scroll to a box already cut by the bar when the bar changes width, even if the text rewraps', async () => {
    await abrirLocais()
    const caixaDoItem = screen.getByRole('checkbox', { name: 'Selecionar Local 1' })
    caixas.set(caixaDoItem, { top: 480, bottom: 580 })
    await selecionar('Local 1')
    rolagem.mockClear()

    medidaDaBarra.width = 320
    redimensionar()
    medidaDaBarra.top = 540
    redimensionar()
    Object.assign(medidaDaBarra, { width: 305, top: 500 })
    redimensionar()

    expect(rolagem).not.toHaveBeenCalled()
  })

  it('scrolls when the bar top goes up and covers the marked item that was clear of it', async () => {
    await abrirLocais()
    caixas.set(screen.getByRole('checkbox', { name: 'Selecionar Local 1' }), { top: 440, bottom: 484 })
    await selecionar('Local 1')
    expect(rolagem).not.toHaveBeenCalled()

    medidaDaBarra.top = 440
    redimensionar()

    expect(rolagem).toHaveBeenCalledWith(expect.objectContaining({ block: 'nearest' }))
  })

  it('does not move the page when "Limpar seleção" stays clear of the bar', async () => {
    await abrirLocais()

    await userEvent.click(screen.getByRole('button', { name: 'Selecionar os 2 da lista' }))

    expect(rolagem).not.toHaveBeenCalled()
  })

  it('takes the focus to the list header when the result card is closed, not to the item, and shows it if it is out of view', async () => {
    const cartao = await abrirCartaoComFalha()
    const cabecalho = screen.getByRole('button', { name: 'Selecionar os 2 da lista' })
    caixas.set(cabecalho, { top: -300, bottom: -256 })
    rolagem.mockClear()

    await userEvent.click(within(cartao).getByRole('button', { name: 'Fechar aviso' }))

    await waitFor(() => expect(cabecalho).toHaveFocus())
    expect(rolagem).toHaveBeenCalledWith({ block: 'nearest' })
  })

  it('counts the bottom navigation, not the hidden side menu, as covering the focus destination', async () => {
    const cartao = await abrirCartaoComFalha()
    const [menuLateral, barraDeBaixo] = Array.from(document.querySelectorAll("nav[aria-label='Principal']"))
    caixas.set(menuLateral as Element, { top: 0, bottom: 0 })
    caixas.set(barraDeBaixo as Element, { top: 700, bottom: 780 })
    const cabecalho = screen.getByRole('button', { name: 'Selecionar os 2 da lista' })
    caixas.set(cabecalho, { top: 700, bottom: 744 })
    rolagem.mockClear()

    await userEvent.click(within(cartao).getByRole('button', { name: 'Fechar aviso' }))

    await waitFor(() => expect(cabecalho).toHaveFocus())
    expect(rolagem).toHaveBeenCalledWith({ block: 'nearest' })
  })

  it('gives the focus to the first item in view when "Desmarcar todos" is pressed far from the marked item', async () => {
    await abrirLocais()
    await selecionar('Local 1')
    caixas.set(screen.getByRole('checkbox', { name: 'Selecionar Local 1' }), { top: -900, bottom: -856 })

    await userEvent.click(screen.getByRole('button', { name: 'Desmarcar todos' }))

    await waitFor(() => expect(screen.getByRole('checkbox', { name: 'Selecionar Local 2' })).toHaveFocus())
  })

  it('returns to the button of the card when the correction opened from it is cancelled', async () => {
    const cartao = await abrirCartaoComFalha()
    const corrigir = within(cartao).getByRole('button', { name: 'Corrigir' })
    await userEvent.click(corrigir)

    await userEvent.click(await screen.findByRole('button', { name: 'Cancelar' }))

    await waitFor(() => expect(corrigir).toHaveFocus())
  })

  it.each([404, 409])('takes the failure off the card after a %s opened from it, updates the title and focuses the card', async (status) => {
    const cartao = await corrigirPeloCartaoComResposta(status)

    await waitFor(() => expect(within(cartao).getByRole('heading', { name: '0 aprovados.' })).toHaveFocus())
    expect(within(cartao).queryByText('Local 1')).not.toBeInTheDocument()
  })
})
