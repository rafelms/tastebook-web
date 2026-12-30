import { onlineManager } from '@tanstack/react-query'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, api, limparApi, type Chamada } from '@/test/apiMock'
import { palmas, perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const cozinhas = [
  { id: 1, slug: 'brasileira', name: 'Brasileira' },
  { id: 2, slug: 'peixes', name: 'Peixes' },
]

const cantina = {
  id: 'r1',
  name: 'Cantina da Orla',
  address: 'Av. Parque, 10',
  postalCode: '77001000',
  neighborhood: 'Graciosa',
  city: palmas,
  cuisine: cozinhas[1],
  lat: -10.184,
  lng: -48.333,
  status: 'active' as const,
}

const forno = { ...cantina, id: 'r2', name: 'Forno de Pedra', postalCode: null, status: 'hidden' as const }

const pagina = (items: unknown[], extra = {}) => ({
  status: 200,
  body: { items, page: 0, size: 20, totalItems: items.length, totalPages: 1, ...extra },
})

const problema = (status: number, detail: string, errors?: Record<string, string>) => ({
  status,
  body: { title: 'Erro', status, detail, errors },
})

const admin = { ...perfilDaAna, admin: true }

const ultimaBusca = () => api.GET.mock.calls.filter(([caminho]) => caminho === '/api/admin/restaurants').at(-1)?.[1]?.params?.query

async function abrirLista(caminho = '/equipe/restaurantes') {
  const resultado = renderRota(caminho)
  await screen.findByRole('heading', { level: 1, name: 'Restaurantes' })
  return resultado
}

async function abrirNovo() {
  const resultado = renderRota('/equipe/restaurantes/novo')
  await screen.findByRole('heading', { level: 1, name: 'Novo restaurante' })
  await esperarCozinhas()
  return resultado
}

async function abrirEdicao() {
  const resultado = await abrirLista()
  await userEvent.click(await screen.findByRole('link', { name: 'Editar Cantina da Orla' }))
  await screen.findByRole('heading', { level: 1, name: 'Editar restaurante' })
  return resultado
}

async function esperarCozinhas() {
  const campo = screen.getByRole('combobox', { name: 'Tipo de comida' })
  await waitFor(() => expect(campo).toHaveTextContent('Escolha'))
}

async function preencher() {
  await userEvent.type(screen.getByLabelText('Nome'), 'Sushi do Lago')
  await userEvent.type(screen.getByLabelText('Endereço'), 'Quadra 104 Sul, 10')
  await userEvent.type(screen.getByLabelText('CEP'), '77001234')
  await userEvent.type(screen.getByLabelText('Bairro'), 'Plano Diretor Sul')
  await userEvent.type(screen.getByRole('combobox', { name: 'Cidade' }), 'pal')
  await userEvent.click(await screen.findByRole('option', { name: 'Palmas, TO' }))
  await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))
  await userEvent.click(await screen.findByRole('option', { name: 'Peixes' }))
  await userEvent.click(screen.getByLabelText('Latitude'))
  await userEvent.paste('-10.184000, -48.333000')
}

const salvar = () => userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

beforeEach(() => {
  limparApi()
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', { status: 200, body: admin })
  aoChamar('GET', '/api/admin/restaurants', pagina([cantina, forno]))
  aoChamar('GET', '/api/cuisines', pagina(cozinhas))
  aoChamar('GET', '/api/cities', pagina([palmas]))
})

async function reconectar() {
  await act(async () => {
    onlineManager.setOnline(false)
    onlineManager.setOnline(true)
  })
}

describe('access', () => {
  it.each(['/equipe/restaurantes', '/equipe/restaurantes/novo', '/equipe/restaurantes/r1'])(
    'shows page not found at %s to who is not admin',
    async (caminho) => {
      aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
      renderRota(caminho)

      expect(await screen.findByRole('heading', { level: 1, name: 'Página não encontrada' })).toBeInTheDocument()
      expect(api.GET).not.toHaveBeenCalledWith('/api/admin/restaurants', expect.anything())
    },
  )

  it('offers "Restaurantes" in the profile only to an admin', async () => {
    const { router } = renderRota('/perfil')

    await userEvent.click(await screen.findByRole('link', { name: 'Restaurantes' }))

    expect(router.state.location.pathname).toBe('/equipe/restaurantes')
  })

  it('hides the profile item from who is not admin', async () => {
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
    renderRota('/perfil')

    await screen.findByRole('heading', { level: 1, name: 'Ana Silva' })

    expect(screen.queryByRole('link', { name: 'Restaurantes' })).not.toBeInTheDocument()
  })

  it('leaves for page not found when the API says the person is no longer admin', async () => {
    aoChamar('GET', '/api/admin/restaurants', () => {
      aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
      return problema(403, 'Acesso negado')
    })
    renderRota('/equipe/restaurantes')

    expect(await screen.findByRole('heading', { level: 1, name: 'Página não encontrada' })).toBeInTheDocument()
  })

  it('leaves for page not found when saving is forbidden', async () => {
    aoChamar('POST', '/api/admin/restaurants', () => {
      aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
      return problema(403, 'Acesso negado')
    })
    await abrirNovo()
    await preencher()
    await salvar()

    expect(await screen.findByRole('heading', { level: 1, name: 'Página não encontrada' })).toBeInTheDocument()
  })
})

describe('list', () => {
  it('shows each restaurant, the total and which one is hidden', async () => {
    await abrirLista()

    const oculto = await screen.findByRole('article', { name: 'Forno de Pedra' })
    expect(within(oculto).getByText('Oculto')).toBeInTheDocument()
    expect(within(screen.getByRole('article', { name: 'Cantina da Orla' })).queryByText('Oculto')).not.toBeInTheDocument()
    expect(screen.getByText('2 restaurantes')).toBeInTheDocument()
    expect(ultimaBusca()).toEqual({ q: undefined, status: undefined, page: 0, size: 20 })
  })

  it('filters by situation', async () => {
    await abrirLista()

    await userEvent.click(screen.getByRole('button', { name: 'Ocultos' }))

    await waitFor(() => expect(ultimaBusca()).toMatchObject({ status: 'hidden' }))
    expect(screen.getByRole('button', { name: 'Ocultos' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('searches after a pause, trimming and never sending only spaces', async () => {
    await abrirLista()

    await userEvent.type(screen.getByRole('searchbox', { name: 'Buscar restaurante' }), '   ')
    await userEvent.type(screen.getByRole('searchbox'), 'orla ')

    await waitFor(() => expect(ultimaBusca()).toMatchObject({ q: 'orla' }))
    const buscas = api.GET.mock.calls.filter(([caminho]) => caminho === '/api/admin/restaurants')
    expect(buscas.map(([, chamada]) => chamada?.params?.query?.q)).toEqual([undefined, 'orla'])
  })

  it('adds the next page with "Mostrar mais" and drops the button on the last one', async () => {
    aoChamar('GET', '/api/admin/restaurants', ({ params }: Chamada) =>
      params?.query?.page === 0
        ? pagina([cantina], { totalItems: 2, totalPages: 2 })
        : pagina([forno], { page: 1, totalItems: 2, totalPages: 2 }),
    )
    await abrirLista()

    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))

    expect(await screen.findByRole('article', { name: 'Forno de Pedra' })).toBeInTheDocument()
    expect(screen.getByRole('article', { name: 'Cantina da Orla' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Mostrar mais' })).not.toBeInTheDocument()
  })

  it('says there is nothing yet', async () => {
    aoChamar('GET', '/api/admin/restaurants', pagina([]))
    await abrirLista()

    expect(await screen.findByText('Nada por aqui ainda.')).toBeInTheDocument()
  })

  it('says the search found nothing', async () => {
    aoChamar('GET', '/api/admin/restaurants', pagina([]))
    await abrirLista('/equipe/restaurantes?q=xyz')

    expect(await screen.findByText('Nenhum restaurante encontrado.')).toBeInTheDocument()
  })

  it('shows the error and tries again', async () => {
    aoChamar('GET', '/api/admin/restaurants', problema(429, 'x'))
    await abrirLista()
    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas')

    aoChamar('GET', '/api/admin/restaurants', pagina([cantina]))
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(await screen.findByRole('article', { name: 'Cantina da Orla' })).toBeInTheDocument()
  })
})

describe('hide and reactivate', () => {
  it('asks before hiding and gives the focus back when cancelled', async () => {
    await abrirLista()
    const ocultar = await screen.findByRole('button', { name: 'Ocultar Cantina da Orla' })

    await userEvent.click(ocultar)
    expect(screen.getByRole('alertdialog', { name: 'Ocultar Cantina da Orla?' })).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(ocultar).toHaveFocus())
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('hides after confirming, announces it and keeps a sensible focus', async () => {
    let ocultado = false
    aoChamar('GET', '/api/admin/restaurants', () => pagina(ocultado ? [] : [cantina]))
    aoChamar('PATCH', '/api/admin/restaurants/{id}', () => {
      ocultado = true
      return { status: 200, body: { ...cantina, status: 'hidden' } }
    })
    await abrirLista('/equipe/restaurantes?status=active')

    await userEvent.click(await screen.findByRole('button', { name: 'Ocultar Cantina da Orla' }))
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ocultar' }))

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
    expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('Restaurante ocultado.')
    expect(api.PATCH).toHaveBeenCalledWith('/api/admin/restaurants/{id}', {
      params: { path: { id: 'r1' } },
      body: { status: 'hidden' },
    })
  })

  it('keeps the dialog open with the error', async () => {
    aoChamar('PATCH', '/api/admin/restaurants/{id}', problema(404, 'Restaurante não encontrado'))
    await abrirLista()

    await userEvent.click(await screen.findByRole('button', { name: 'Ocultar Cantina da Orla' }))
    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ocultar' }))

    expect(await within(screen.getByRole('alertdialog')).findByRole('alert')).toHaveTextContent('Restaurante não encontrado')
  })

  it('reactivates without asking', async () => {
    aoChamar('PATCH', '/api/admin/restaurants/{id}', { status: 200, body: { ...forno, status: 'active' } })
    await abrirLista()

    await userEvent.click(await screen.findByRole('button', { name: 'Reativar Forno de Pedra' }))

    await waitFor(() => expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('Restaurante reativado.'))
    expect(api.PATCH).toHaveBeenCalledWith('/api/admin/restaurants/{id}', {
      params: { path: { id: 'r2' } },
      body: { status: 'active' },
    })
  })
})

describe('create', () => {
  it('sends every field and returns to the list with a notice', async () => {
    aoChamar('POST', '/api/admin/restaurants', { status: 201, body: cantina })
    const { router } = await abrirNovo()

    await preencher()
    expect(screen.getByLabelText('Longitude')).toHaveValue('-48.333000')
    await salvar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/equipe/restaurantes'))
    expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('Restaurante cadastrado.')
    expect(api.POST).toHaveBeenCalledWith('/api/admin/restaurants', {
      body: {
        name: 'Sushi do Lago',
        address: 'Quadra 104 Sul, 10',
        postalCode: '77001234',
        neighborhood: 'Plano Diretor Sul',
        cityId: palmas.id,
        cuisineId: 2,
        lat: -10.184,
        lng: -48.333,
      },
    })
  })

  it('points out what is missing and focuses the first field', async () => {
    await abrirNovo()

    await salvar()

    expect(screen.getByLabelText('Nome')).toHaveFocus()
    expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('Digite o nome do restaurante.')
    expect(screen.getByRole('combobox', { name: 'Cidade' })).toHaveAccessibleDescription('Escolha uma cidade da lista.')
    expect(screen.getByLabelText('Tipo de comida')).toHaveAccessibleDescription('Escolha o tipo de comida.')
    expect(screen.getByLabelText('Latitude')).toHaveAccessibleDescription(expect.stringContaining('-90 a 90'))
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('turns pasted tabs into spaces', async () => {
    await abrirNovo()

    await userEvent.click(screen.getByLabelText('Nome'))
    await userEvent.paste('Sushi\tdo Lago')

    expect(screen.getByLabelText('Nome')).toHaveValue('Sushi do Lago')
  })

  it('puts each API field error under its field', async () => {
    aoChamar(
      'POST',
      '/api/admin/restaurants',
      problema(400, 'Campos inválidos', {
        name: 'erro do nome',
        cityId: 'erro da cidade',
        cuisineId: 'erro da cozinha',
        lat: 'erro da latitude',
        lng: 'erro da longitude',
      }),
    )
    await abrirNovo()
    await preencher()

    await salvar()

    await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription('erro do nome'))
    expect(screen.getByRole('combobox', { name: 'Cidade' })).toHaveAccessibleDescription('erro da cidade')
    expect(screen.getByLabelText('Tipo de comida')).toHaveAccessibleDescription('erro da cozinha')
    expect(screen.getByLabelText('Latitude')).toHaveAccessibleDescription(expect.stringContaining('erro da latitude'))
    expect(screen.getByLabelText('Longitude')).toHaveAccessibleDescription(expect.stringContaining('erro da longitude'))
  })

  it.each([
    [400, 'Requisição inválida', 'Requisição inválida'],
    [422, 'Cidade não encontrada', 'Cidade não encontrada'],
    [429, 'x', 'Muitas tentativas em pouco tempo.'],
  ])('shows a %s without field errors in the form', async (status, detail, mensagem) => {
    aoChamar('POST', '/api/admin/restaurants', problema(status, detail))
    await abrirNovo()
    await preencher()

    await salvar()

    expect(await screen.findByRole('alert')).toHaveTextContent(mensagem)
    expect(screen.getByLabelText('Nome')).toHaveValue('Sushi do Lago')
  })

  it('suggests reactivating a hidden one after a conflict', async () => {
    aoChamar('POST', '/api/admin/restaurants', problema(409, 'Já existe um restaurante igual'))
    const { router } = await abrirNovo()
    await preencher()

    await salvar()
    expect(await screen.findByRole('alert')).toHaveTextContent('Já existe um restaurante igual')
    await userEvent.click(screen.getByRole('link', { name: 'Ver ocultos' }))

    expect(router.state.location.search).toBe('?status=hidden&q=Sushi+do+Lago')
    await waitFor(() => expect(ultimaBusca()).toMatchObject({ status: 'hidden', q: 'Sushi do Lago' }))
  })

  it('offers to load the cuisines again', async () => {
    aoChamar('GET', '/api/cuisines', problema(503, 'x'))
    renderRota('/equipe/restaurantes/novo')
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado')

    aoChamar('GET', '/api/cuisines', pagina(cozinhas))
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    await esperarCozinhas()
    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))
    expect(await screen.findByRole('option', { name: 'Peixes' })).toBeInTheDocument()
  })

  it('does not open the cuisine list after a tap while loading, when the answer arrives later', async () => {
    const resposta = respostaSegurada(pagina(cozinhas))
    aoChamar('GET', '/api/cuisines', resposta.tratador)
    renderRota('/equipe/restaurantes/novo')
    await screen.findByRole('heading', { level: 1, name: 'Novo restaurante' })
    const campo = screen.getByRole('combobox', { name: 'Tipo de comida' })

    await userEvent.click(campo)
    await userEvent.click(screen.getByLabelText('Nome'))
    await userEvent.type(screen.getByLabelText('Nome'), 'Sushi')
    await resposta.liberar()

    await waitFor(() => expect(campo).toHaveTextContent('Escolha'))
    expect(campo).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByLabelText('Nome')).toHaveFocus()
    expect(screen.getByLabelText('Nome')).toHaveValue('Sushi')
  })

  it.each([
    ['a tap', (campo: HTMLElement) => userEvent.click(campo)],
    ['Enter', () => userEvent.keyboard('{Enter}')],
    ['a seta para baixo', () => userEvent.keyboard('{ArrowDown}')],
    ['Espaço', () => userEvent.keyboard(' ')],
  ])('does not open the cuisine list after %s on a failed load, once "Tentar de novo" brings the options', async (_, abrir) => {
    aoChamar('GET', '/api/cuisines', problema(503, 'x'))
    renderRota('/equipe/restaurantes/novo')
    expect(await screen.findByRole('alert')).toHaveTextContent('Algo deu errado')
    const campo = screen.getByRole('combobox', { name: 'Tipo de comida' })

    campo.focus()
    await abrir(campo)
    aoChamar('GET', '/api/cuisines', pagina(cozinhas))
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))
    await waitFor(() => expect(campo).toHaveTextContent('Escolha'))
    await userEvent.click(screen.getByLabelText('Nome'))

    expect(campo).toHaveAttribute('aria-expanded', 'false')
    expect(screen.getByLabelText('Nome')).toHaveFocus()
  })

  it('focuses the cuisine choice when it is the only missing field', async () => {
    await abrirNovo()
    await userEvent.type(screen.getByLabelText('Nome'), 'Sushi do Lago')
    await userEvent.type(screen.getByLabelText('Endereço'), 'Quadra 104 Sul, 10')
    await userEvent.type(screen.getByLabelText('CEP'), '77001234')
    await userEvent.type(screen.getByLabelText('Bairro'), 'Plano Diretor Sul')
    await userEvent.type(screen.getByRole('combobox', { name: 'Cidade' }), 'pal')
    await userEvent.click(await screen.findByRole('option', { name: 'Palmas, TO' }))
    await userEvent.click(screen.getByLabelText('Latitude'))
    await userEvent.paste('-10.184000, -48.333000')

    await salvar()

    const campo = screen.getByRole('combobox', { name: 'Tipo de comida' })
    await waitFor(() => expect(campo).toHaveFocus())
    expect(campo).toHaveAccessibleDescription('Escolha o tipo de comida.')
  })

  it('focuses the field the API refused', async () => {
    aoChamar('POST', '/api/admin/restaurants', problema(400, 'Campos inválidos', { name: 'erro do nome' }))
    await abrirNovo()
    await preencher()

    await salvar()

    await waitFor(() => expect(screen.getByLabelText('Nome')).toHaveFocus())
  })
})

describe('edit', () => {
  it('starts filled and sends only what changed', async () => {
    aoChamar('PATCH', '/api/admin/restaurants/{id}', { status: 200, body: { ...cantina, neighborhood: 'Centro' } })
    const { router } = await abrirEdicao()
    expect(screen.getByLabelText('Nome')).toHaveValue('Cantina da Orla')
    expect(screen.getByRole('combobox', { name: 'Cidade' })).toHaveValue('Palmas, TO')
    expect(screen.getByLabelText('Latitude')).toHaveValue('-10.184')

    await userEvent.clear(screen.getByLabelText('Bairro'))
    await userEvent.type(screen.getByLabelText('Bairro'), 'Centro')
    await userEvent.clear(screen.getByLabelText('Latitude'))
    await userEvent.type(screen.getByLabelText('Latitude'), '-10,184000')
    await salvar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/equipe/restaurantes'))
    expect(api.PATCH).toHaveBeenCalledWith('/api/admin/restaurants/{id}', {
      params: { path: { id: 'r1' } },
      body: { neighborhood: 'Centro' },
    })
    expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('Alterações salvas.')
  })

  it('returns without sending when nothing changed', async () => {
    const { router } = await abrirEdicao()

    await salvar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/equipe/restaurantes'))
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('returns to the list, with the same filters, on cancel', async () => {
    const { router } = await abrirLista('/equipe/restaurantes?status=active')
    await userEvent.click(await screen.findByRole('link', { name: 'Editar Cantina da Orla' }))

    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(router.state.location.search).toBe('?status=active')
  })

  it('goes back to the list on a direct link or reload', async () => {
    const { router } = renderRota('/equipe/restaurantes/r1')

    await screen.findByRole('heading', { level: 1, name: 'Restaurantes' })

    expect(router.state.location.pathname).toBe('/equipe/restaurantes')
  })
})

function respostaSegurada(resposta: { status: number; body?: unknown }) {
  let liberar = () => {}
  const promessa = new Promise<typeof resposta>((resolver) => {
    liberar = () => resolver(resposta)
  })
  return { tratador: () => promessa, liberar: () => act(async () => liberar()) }
}

describe('postal code', () => {
  it('formats the CEP as it is typed, with the hyphen after five digits', async () => {
    await abrirNovo()

    await userEvent.type(screen.getByLabelText('CEP'), '77001234')

    expect(screen.getByLabelText('CEP')).toHaveValue('77001-234')
  })

  it('accepts a pasted CEP, with or without the hyphen', async () => {
    await abrirNovo()

    await userEvent.click(screen.getByLabelText('CEP'))
    await userEvent.paste('77001-234')

    expect(screen.getByLabelText('CEP')).toHaveValue('77001-234')
  })

  it('takes a complete CEP from a longer pasted text and replaces the whole field', async () => {
    await abrirNovo()

    await userEvent.click(screen.getByLabelText('CEP'))
    await userEvent.paste('Quadra 102, 77001-234')

    expect(screen.getByLabelText('CEP')).toHaveValue('77001-234')
  })

  it('keeps accepting a pasted CEP written with dots and spaces', async () => {
    await abrirNovo()

    await userEvent.click(screen.getByLabelText('CEP'))
    await userEvent.paste(' 77.001-234 ')

    expect(screen.getByLabelText('CEP')).toHaveValue('77001-234')
  })

  it('pastes text without a complete CEP as before, only its digits', async () => {
    await abrirNovo()

    await userEvent.click(screen.getByLabelText('CEP'))
    await userEvent.paste('Quadra 102')

    expect(screen.getByLabelText('CEP')).toHaveValue('102')
  })

  it('replaces a filled CEP with a pasted one, even with the caret at the end', async () => {
    await abrirNovo()
    const cep = screen.getByLabelText('CEP')
    await userEvent.type(cep, '77001234')

    await userEvent.paste('88005000')

    expect(cep).toHaveValue('88005-000')
  })

  it('keeps the caret where the person is editing, not at the end', async () => {
    await abrirNovo()
    const cep = screen.getByLabelText('CEP') as HTMLInputElement
    await userEvent.type(cep, '77001234')

    cep.focus()
    cep.setSelectionRange(1, 1)
    await userEvent.keyboard('9')

    await waitFor(() => expect(cep.selectionStart).toBe(2))
    expect(cep).toHaveValue('79700-123')
  })

  it('deletes the digit after the hyphen when Delete is pressed right before it', async () => {
    await abrirNovo()
    const cep = screen.getByLabelText('CEP') as HTMLInputElement
    await userEvent.type(cep, '77001234')

    cep.focus()
    cep.setSelectionRange(5, 5)
    await userEvent.keyboard('{Delete}')
    await waitFor(() => expect(cep).toHaveValue('77001-34'))
    expect(cep.selectionStart).toBe(5)

    await userEvent.keyboard('{Delete}')
    await waitFor(() => expect(cep).toHaveValue('77001-4'))
    expect(cep.selectionStart).toBe(5)
  })

  it('drops a letter typed in the middle and keeps the caret there', async () => {
    await abrirNovo()
    const cep = screen.getByLabelText('CEP') as HTMLInputElement
    await userEvent.type(cep, '77001234')

    cep.focus()
    cep.setSelectionRange(2, 2)
    await userEvent.keyboard('a')

    await waitFor(() => expect(cep.selectionStart).toBe(2))
    expect(cep).toHaveValue('77001-234')
  })

  it.each([
    ['empty', '', 'Digite o CEP.'],
    ['incomplete', '770', 'Digite os 8 números do CEP.'],
    ['77000-000', '77000-000', 'Digite um CEP válido.'],
  ])('refuses a %s CEP before sending and focuses it', async (_, valor, mensagem) => {
    await abrirNovo()
    await preencher()
    const cep = screen.getByLabelText('CEP')
    await userEvent.clear(cep)
    if (valor) {
      await userEvent.type(cep, valor)
    }

    await salvar()

    await waitFor(() => expect(cep).toHaveFocus())
    expect(cep).toHaveAccessibleDescription(expect.stringContaining(mensagem))
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('shows the API refusal of the CEP under its field', async () => {
    aoChamar(
      'POST',
      '/api/admin/restaurants',
      problema(400, 'Campos inválidos', { postalCode: 'deve ter 8 dígitos e não pode ser 77000000' }),
    )
    await abrirNovo()
    await preencher()

    await salvar()

    await waitFor(() => expect(screen.getByLabelText('CEP')).toHaveAccessibleDescription(expect.stringContaining('deve ter 8 dígitos')))
  })

  it('opens an edit with the saved CEP formatted', async () => {
    await abrirEdicao()

    expect(screen.getByLabelText('CEP')).toHaveValue('77001-000')
  })

  it('does not count only the mask as a change', async () => {
    const { router } = await abrirEdicao()

    await userEvent.clear(screen.getByLabelText('CEP'))
    await userEvent.type(screen.getByLabelText('CEP'), '77001000')
    await salvar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/equipe/restaurantes'))
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('opens an edit without CEP empty and does not save until it is filled', async () => {
    aoChamar('GET', '/api/admin/restaurants', pagina([{ ...cantina, postalCode: null }, forno]))
    aoChamar('PATCH', '/api/admin/restaurants/{id}', { status: 200, body: { ...cantina, postalCode: '77001234' } })
    await abrirEdicao()
    expect(screen.getByLabelText('CEP')).toHaveValue('')

    await userEvent.type(screen.getByLabelText('Bairro'), ' Centro')
    await salvar()
    expect(screen.getByLabelText('CEP')).toHaveAccessibleDescription(expect.stringContaining('Digite o CEP.'))
    expect(api.PATCH).not.toHaveBeenCalled()

    await userEvent.type(screen.getByLabelText('CEP'), '77001234')
    await salvar()

    await waitFor(() => expect(api.PATCH).toHaveBeenCalled())
    expect(api.PATCH).toHaveBeenCalledWith('/api/admin/restaurants/{id}', {
      params: { path: { id: 'r1' } },
      body: { neighborhood: 'Graciosa Centro', postalCode: '77001234' },
    })
  })

  it('shows the API message when an edit without CEP is refused', async () => {
    aoChamar('GET', '/api/admin/restaurants', pagina([{ ...cantina, postalCode: null }, forno]))
    aoChamar('PATCH', '/api/admin/restaurants/{id}', problema(422, 'Informe o CEP do restaurante antes de alterar seus dados'))
    await abrirEdicao()
    await userEvent.type(screen.getByLabelText('Bairro'), ' Centro')
    await userEvent.type(screen.getByLabelText('CEP'), '77001234')

    await salvar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Informe o CEP do restaurante antes de alterar seus dados')
  })
})

describe('without connection', () => {
  afterEach(() => onlineManager.setOnline(true))

  it('tries at once and says so instead of waiting for the network', async () => {
    await abrirNovo()
    await preencher()
    aoChamar('POST', '/api/admin/restaurants', () => Promise.reject(new TypeError('Failed to fetch')))
    act(() => onlineManager.setOnline(false))

    await salvar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Confira sua conexão')
    act(() => onlineManager.setOnline(true))
    expect(api.POST).toHaveBeenCalledTimes(1)
  })

  it('keeps what was typed when refreshing the profile fails', async () => {
    const { queryClient } = await abrirNovo()
    await userEvent.type(screen.getByLabelText('Nome'), 'Sushi do Lago')
    aoChamar('GET', '/api/me', () => Promise.reject(new TypeError('Failed to fetch')))

    await act(() => queryClient.invalidateQueries({ queryKey: ['contas', 'me'] }))
    await act(() => new Promise((resolver) => setTimeout(resolver, 50)))

    expect(queryClient.getQueryState(['contas', 'me'])?.status).toBe('error')
    expect(screen.getByLabelText('Nome')).toHaveValue('Sushi do Lago')
  })

  it('loads the list by itself when the connection comes back', async () => {
    aoChamar('GET', '/api/admin/restaurants', () => Promise.reject(new TypeError('Failed to fetch')))
    await abrirLista()
    await screen.findByRole('alert')
    aoChamar('GET', '/api/admin/restaurants', {
      status: 200,
      body: { items: [], page: 0, size: 20, totalItems: 0, totalPages: 0 },
    })

    await reconectar()

    expect(await screen.findByText('Nada por aqui ainda.')).toBeInTheDocument()
  })
})

describe('repeated actions', () => {
  it.each([
    ['Ocultar Cantina da Orla', true],
    ['Reativar Forno de Pedra', false],
  ])('sends only once on a double click on "%s"', async (nome, confirma) => {
    const resposta = respostaSegurada({ status: 200, body: cantina })
    aoChamar('PATCH', '/api/admin/restaurants/{id}', resposta.tratador)
    await abrirLista()
    let botao = await screen.findByRole('button', { name: nome })
    if (confirma) {
      await userEvent.click(botao)
      botao = within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Ocultar' })
    }

    act(() => {
      botao.click()
      botao.click()
    })
    await resposta.liberar()

    expect(api.PATCH).toHaveBeenCalledTimes(1)
  })

  it('disables the other items while one is being reactivated', async () => {
    const outro = { ...forno, id: 'r3', name: 'Outro Oculto' }
    aoChamar('GET', '/api/admin/restaurants', pagina([cantina, forno, outro]))
    const resposta = respostaSegurada({ status: 200, body: forno })
    aoChamar('PATCH', '/api/admin/restaurants/{id}', resposta.tratador)
    await abrirLista()

    await userEvent.click(await screen.findByRole('button', { name: 'Reativar Forno de Pedra' }))

    expect(screen.getByRole('button', { name: 'Reativar Outro Oculto' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Ocultar Cantina da Orla' })).toBeDisabled()
    await resposta.liberar()
    expect(screen.getByRole('button', { name: 'Reativar Outro Oculto' })).toBeEnabled()
  })
})

describe('notices', () => {
  const aviso = () => screen.getByRole('status', { name: 'Aviso' })

  it('announces a repeated notice again and keeps it for the whole time', async () => {
    aoChamar('PATCH', '/api/admin/restaurants/{id}', { status: 200, body: forno })
    await abrirLista()
    const botao = await screen.findByRole('button', { name: 'Reativar Forno de Pedra' })
    vi.useFakeTimers({ shouldAdvanceTime: true })
    const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

    fireEvent.click(botao)
    await passar(100)
    const primeiro = aviso().firstElementChild
    await passar(3000)
    fireEvent.click(botao)
    await passar(2000)

    expect(aviso()).toHaveTextContent('Restaurante reativado.')
    expect(aviso().firstElementChild).not.toBe(primeiro)
    await passar(2500)
    expect(aviso()).toBeEmptyDOMElement()
    vi.useRealTimers()
  })

  it('drops the list notice when leaving the list', async () => {
    aoChamar('PATCH', '/api/admin/restaurants/{id}', { status: 200, body: forno })
    await abrirLista()
    await userEvent.click(await screen.findByRole('button', { name: 'Reativar Forno de Pedra' }))
    await waitFor(() => expect(aviso()).toHaveTextContent('Restaurante reativado.'))

    await userEvent.click(screen.getByRole('link', { name: 'Novo restaurante' }))

    expect(aviso()).toBeEmptyDOMElement()
  })
})

describe('loading and focus', () => {
  it('shows the next page error at the end and its retry as loading', async () => {
    const resposta = respostaSegurada(pagina([forno], { page: 1, totalItems: 2, totalPages: 2 }))
    let falhar = true
    aoChamar('GET', '/api/admin/restaurants', ({ params }: Chamada) => {
      if (params?.query?.page === 0) {
        return pagina([cantina], { totalItems: 2, totalPages: 2 })
      }
      return falhar ? problema(503, 'x') : resposta.tratador()
    })
    await abrirLista()
    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))
    const alerta = await screen.findByRole('alert')
    const item = screen.getByRole('article', { name: 'Cantina da Orla' })
    expect(item.compareDocumentPosition(alerta)).toBe(Node.DOCUMENT_POSITION_FOLLOWING)

    falhar = false
    await userEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }))

    expect(screen.getByRole('button', { name: 'Carregando…' })).toBeInTheDocument()
    await resposta.liberar()
    expect(await screen.findByRole('article', { name: 'Forno de Pedra' })).toBeInTheDocument()
  })

  it('keeps the focus on "Salvar" after a general error', async () => {
    const resposta = respostaSegurada(problema(503, 'x'))
    aoChamar('POST', '/api/admin/restaurants', resposta.tratador)
    await abrirNovo()
    await preencher()
    const botao = screen.getByRole('button', { name: 'Salvar' })

    await userEvent.click(botao)
    expect(botao).toHaveAttribute('aria-disabled', 'true')
    expect(botao).not.toBeDisabled()
    await userEvent.click(botao)
    await resposta.liberar()

    expect(api.POST).toHaveBeenCalledTimes(1)
    expect(botao).toHaveFocus()
  })
})

describe('while a reactivation is still refreshing the list', () => {
  it('ignores "Ocultar" on the same item and still announces the reactivation', async () => {
    const reativado = { ...forno, status: 'active' as const }
    const atualizacao = respostaSegurada(pagina([reativado]))
    aoChamar('GET', '/api/admin/restaurants', pagina([forno]))
    aoChamar('PATCH', '/api/admin/restaurants/{id}', () => {
      aoChamar('GET', '/api/admin/restaurants', atualizacao.tratador)
      return { status: 200, body: reativado }
    })
    await abrirLista()

    await userEvent.click(await screen.findByRole('button', { name: 'Reativar Forno de Pedra' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Ocultar Forno de Pedra' }))

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    await atualizacao.liberar()
    await waitFor(() => expect(screen.getByRole('status', { name: 'Aviso' })).toHaveTextContent('Restaurante reativado.'))
  })
})

describe('focus after reactivating', () => {
  afterEach(() => vi.restoreAllMocks())

  it.each([
    ['success', { status: 200, body: { ...forno, status: 'active' } }, 'Restaurante reativado.'],
    ['failure', problema(503, 'x'), 'Algo deu errado'],
  ])('scrolls to the button only with the notice of a %s on screen', async (_nome, resposta, texto) => {
    aoChamar('PATCH', '/api/admin/restaurants/{id}', resposta)
    await abrirLista()
    const botao = await screen.findByRole('button', { name: 'Reativar Forno de Pedra' })
    const naTela: boolean[] = []
    botao.scrollIntoView = vi.fn(() => {
      naTela.push(screen.queryByText(texto, { exact: false }) !== null)
    })
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((quadro) => {
      quadro(0)
      return 0
    })

    await userEvent.click(botao)

    await waitFor(() => expect(naTela).toEqual([true]))
    expect(botao).toHaveFocus()
  })

  it('moves to the title when the reactivated item leaves the list', async () => {
    aoChamar('GET', '/api/admin/restaurants', pagina([forno]))
    aoChamar('PATCH', '/api/admin/restaurants/{id}', () => {
      aoChamar('GET', '/api/admin/restaurants', pagina([]))
      return { status: 200, body: { ...forno, status: 'active' } }
    })
    await abrirLista('/equipe/restaurantes?status=hidden')

    await userEvent.click(await screen.findByRole('button', { name: 'Reativar Forno de Pedra' }))

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
    expect(screen.queryByRole('article')).not.toBeInTheDocument()
  })
})

describe('a slow answer after the person moved elsewhere', () => {
  const sucesso = { status: 200, body: { ...forno, status: 'active' } }
  const busca = () => screen.getByRole('searchbox', { name: 'Buscar restaurante' })
  const chip = () => screen.getByRole('button', { name: 'Ativos' })

  it.each([
    ['success', sucesso, 'Restaurante reativado.'],
    ['failure', problema(503, 'x'), 'Algo deu errado'],
  ])('keeps the focus and the whole typing in the search after a %s', async (_nome, corpo, texto) => {
    const resposta = respostaSegurada(corpo)
    aoChamar('PATCH', '/api/admin/restaurants/{id}', resposta.tratador)
    await abrirLista()
    const botao = await screen.findByRole('button', { name: 'Reativar Forno de Pedra' })
    botao.scrollIntoView = vi.fn()
    await userEvent.click(botao)
    await userEvent.type(busca(), 'Resta')

    await resposta.liberar()
    await screen.findByText(texto, { exact: false })
    await userEvent.keyboard('urante')

    expect(busca()).toHaveValue('Restaurante')
    expect(busca()).toHaveFocus()
    expect(botao.scrollIntoView).not.toHaveBeenCalled()
  })

  it.each([
    ['success', sucesso, 'Restaurante reativado.'],
    ['failure', problema(503, 'x'), 'Algo deu errado'],
  ])('keeps the focus on the filter after a %s', async (_nome, corpo, texto) => {
    const resposta = respostaSegurada(corpo)
    aoChamar('PATCH', '/api/admin/restaurants/{id}', resposta.tratador)
    await abrirLista()
    await userEvent.click(await screen.findByRole('button', { name: 'Reativar Forno de Pedra' }))
    act(() => chip().focus())

    await resposta.liberar()
    await screen.findByText(texto, { exact: false })

    expect(chip()).toHaveFocus()
  })

  it('still moves to the title when the focused item leaves the list', async () => {
    const resposta = respostaSegurada(sucesso)
    aoChamar('GET', '/api/admin/restaurants', pagina([forno]))
    aoChamar('PATCH', '/api/admin/restaurants/{id}', () => {
      aoChamar('GET', '/api/admin/restaurants', pagina([]))
      return resposta.tratador()
    })
    await abrirLista('/equipe/restaurantes?status=hidden')
    await userEvent.click(await screen.findByRole('button', { name: 'Reativar Forno de Pedra' }))

    await resposta.liberar()

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveFocus())
  })

  it('does not scroll to "Tentar de novo" when the next page fails', async () => {
    const resposta = respostaSegurada(problema(503, 'x'))
    aoChamar('GET', '/api/admin/restaurants', ({ params }: Chamada) =>
      params?.query?.page === 0 ? pagina([cantina], { totalItems: 2, totalPages: 2 }) : resposta.tratador(),
    )
    await abrirLista()
    const mais = await screen.findByRole('button', { name: 'Mostrar mais' })
    mais.scrollIntoView = vi.fn()
    await userEvent.click(mais)
    act(() => chip().focus())

    await resposta.liberar()
    await screen.findByRole('alert')

    expect(chip()).toHaveFocus()
    expect(mais.scrollIntoView).not.toHaveBeenCalled()
  })
})

describe('loading the last page', () => {
  const duasPaginas = ({ params }: Chamada) =>
    params?.query?.page === 0
      ? pagina([cantina], { totalItems: 2, totalPages: 2 })
      : pagina([forno], { page: 1, totalItems: 2, totalPages: 2 })

  const item = (nome: string) => screen.getByRole('article', { name: nome }).closest('li')

  it('moves the focus to the first new item', async () => {
    aoChamar('GET', '/api/admin/restaurants', duasPaginas)
    await abrirLista()

    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))

    await waitFor(() => expect(item('Forno de Pedra')).toHaveFocus())
  })

  it('leaves the focus alone when the person moved elsewhere', async () => {
    const resposta = respostaSegurada(pagina([forno], { page: 1, totalItems: 2, totalPages: 2 }))
    aoChamar('GET', '/api/admin/restaurants', (chamada: Chamada) =>
      chamada.params?.query?.page === 0 ? duasPaginas(chamada) : resposta.tratador(),
    )
    await abrirLista()
    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))
    const busca = screen.getByRole('searchbox')
    act(() => busca.focus())

    await resposta.liberar()
    await screen.findByRole('article', { name: 'Forno de Pedra' })

    expect(busca).toHaveFocus()
  })
})

describe('"Tentar de novo" of the team screens', () => {
  it.each([
    ['list', '/equipe/restaurantes', '/api/admin/restaurants', () => pagina([cantina]), () => screen.getByRole('heading', { level: 1, name: 'Restaurantes' })],
    ['cuisines', '/equipe/restaurantes/novo', '/api/cuisines', () => pagina(cozinhas), () => screen.getByRole('combobox', { name: 'Tipo de comida' })],
  ])('keeps the focus on the %s and shows that it is trying', async (_nome, rota, caminho, resposta, destino) => {
    aoChamar('GET', caminho, problema(503, 'x'))
    renderRota(rota)
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' }, { timeout: 3000 })
    let soltar: (valor: { status: number; body?: unknown }) => void = () => {}
    aoChamar('GET', caminho, () => new Promise((resolver) => (soltar = resolver)))

    await userEvent.click(botao)

    expect(botao).toHaveAccessibleName('Tentando de novo…')
    expect(botao).toHaveFocus()
    await act(async () => soltar(resposta()))
    await waitFor(() => expect(destino()).toHaveFocus())
  })
})
