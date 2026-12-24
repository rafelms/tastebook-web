import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, api, limparApi } from '@/test/apiMock'
import { palmas, perfilDaAna } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const cantina = {
  id: 'r1',
  name: 'Cantina Aurora',
  address: 'Rua das Figueiras, 120',
  neighborhood: 'Pinheiros',
  city: palmas,
  cuisine: { id: 1, name: 'Italiana' },
  rating: 87,
  ratingCount: 23,
}
const paginas = (items: unknown[]) => ({ status: 200, body: { items, page: 0, size: 20, totalItems: items.length, totalPages: 1 } })
const massa = { id: 'p1', name: 'Tagliatelle ao ragu', rating: 91, ratingCount: 12 }

const envios = () => api.POST.mock.calls.map(([, chamada]) => chamada?.body)
const publicar = () => userEvent.click(screen.getByRole('button', { name: 'Publicar visita' }))
const nomeDoPrato = (numero = 1) => screen.getByRole('combobox', { name: `Nome do prato ${numero}` })
const notaDoPrato = (numero = 1) => screen.getByRole('textbox', { name: `Nota do prato ${numero}` })
const comentario = () => screen.getByRole('textbox', { name: 'Como foi a experiência?' })

async function abrir() {
  const resultado = renderRota('/nova-visita')
  await screen.findByRole('heading', { level: 1, name: 'Nova visita' })
  return resultado
}

async function escolherRestaurante() {
  await userEvent.type(screen.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }), 'cant')
  await userEvent.click(await screen.findByRole('button', { name: /Cantina Aurora/ }))
}

async function abrirComRestaurante() {
  const resultado = await abrir()
  await escolherRestaurante()
  return resultado
}

beforeEach(() => {
  limparApi()
  api.POST.mockClear()
  prepararSessao(sessaoFalsa)
  aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
  aoChamar('GET', '/api/restaurants', paginas([cantina]))
  aoChamar('GET', '/api/restaurants/{id}', { status: 200, body: cantina })
  aoChamar('GET', '/api/restaurants/{id}/dishes', paginas([massa]))
  aoChamar('GET', '/api/restaurants/{id}/visits', { status: 200, body: { items: [], nextCursor: null } })
  aoChamar('GET', '/api/dishes/{id}/ratings', { status: 200, body: { items: [], nextCursor: null } })
  aoChamar('POST', '/api/visits', { status: 201, body: { id: 'v1' } })
})

describe('new visit', () => {
  it('publishes the visit and shows the restaurant', async () => {
    const { router } = await abrirComRestaurante()
    expect(screen.getByText('Italiana · Pinheiros')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Trocar' })).toHaveFocus()

    await userEvent.click(screen.getByRole('radio', { name: '5 estrelas' }))
    await userEvent.type(nomeDoPrato(), 'Tira')
    await userEvent.type(notaDoPrato(), '9,5')
    await userEvent.type(comentario(), 'Muito bom.{Enter}Volto.')
    await publicar()

    await waitFor(() => expect(router.state.location.pathname).toBe('/r/r1'))
    expect(envios()).toEqual([{ restaurantId: 'r1', stars: 5, comment: 'Muito bom.\nVolto.', dishes: [{ name: 'Tira', score: 95 }] }])
    expect(await screen.findByText('Visita publicada!')).toBeInTheDocument()
    expect(router.state.historyAction).toBe('REPLACE')
  })

  it('starts with four stars and leaves out empty rows, comment and score', async () => {
    await abrirComRestaurante()
    expect(screen.getByRole('radio', { name: '4 estrelas' })).toBeChecked()

    await userEvent.click(screen.getByRole('button', { name: 'Adicionar prato' }))
    expect(nomeDoPrato(2)).toHaveFocus()
    await userEvent.type(nomeDoPrato(2), 'Água')
    await publicar()

    await waitFor(() => expect(envios()).toEqual([{ restaurantId: 'r1', stars: 4, dishes: [{ name: 'Água' }] }]))
  })

  it('replaces tabs in the comment and keeps line breaks', async () => {
    await abrirComRestaurante()

    await userEvent.click(comentario())
    await userEvent.paste('um\tdois\r\ntrês')

    expect(comentario()).toHaveValue('um dois\ntrês')
  })

  it.each([
    ['9.5', 95],
    ['10', 100],
    ['0', 0],
    ['0,1', 1],
  ])('sends the score "%s" as %s tenths', async (texto, decimos) => {
    await abrirComRestaurante()
    await userEvent.type(nomeDoPrato(), 'Prato')
    await userEvent.type(notaDoPrato(), texto)

    await publicar()

    await waitFor(() => expect(envios()[0]).toMatchObject({ dishes: [{ name: 'Prato', score: decimos }] }))
  })

  it.each(['10,1', '9,55'])('refuses the score "%s" without sending', async (texto) => {
    await abrirComRestaurante()
    await userEvent.type(nomeDoPrato(), 'Prato')
    await userEvent.type(notaDoPrato(), texto)

    await publicar()

    expect(screen.getByText('Use uma nota de 0 a 10, com uma casa.')).toBeInTheDocument()
    await waitFor(() => expect(notaDoPrato()).toHaveFocus())
    expect(envios()).toEqual([])
  })

  it('asks for the restaurant and for the name of a scored dish', async () => {
    await abrir()
    await userEvent.type(notaDoPrato(), '8')

    await publicar()

    expect(screen.getByText('Escolha um restaurante.')).toBeInTheDocument()
    expect(screen.getByText('Escreva o nome do prato.')).toBeInTheDocument()
    expect(envios()).toEqual([])
  })

  it('warns about a repeated dish before sending', async () => {
    await abrirComRestaurante()
    await userEvent.type(nomeDoPrato(), 'Tiramisù')
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar prato' }))

    await userEvent.type(nomeDoPrato(2), '  TIRAMISU')

    expect(screen.getByText('Esse prato já está na lista.')).toBeInTheDocument()
    await publicar()
    expect(envios()).toEqual([])
  })

  it('suggests the dishes of the restaurant and offers to create a new one', async () => {
    await abrirComRestaurante()

    await userEvent.type(nomeDoPrato(), 'tag')

    const opcao = await screen.findByRole('option', { name: /Tagliatelle ao ragu/ })
    expect(opcao).toHaveTextContent('nota 9,1')
    expect(screen.getByRole('option', { name: 'Cadastrar “tag”' })).toBeInTheDocument()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(nomeDoPrato()).toHaveValue('Tagliatelle ao ragu')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
    expect(envios()).toEqual([])
  })

  it('does not publish with Enter in a field', async () => {
    await abrirComRestaurante()

    await userEvent.type(notaDoPrato(), '{Enter}')
    await userEvent.type(nomeDoPrato(), 'x{Enter}')

    expect(envios()).toEqual([])
  })

  it('stops at twenty dishes', async () => {
    await abrir()
    for (let total = 1; total < 20; total++) {
      await userEvent.click(screen.getByRole('button', { name: 'Adicionar prato' }))
    }

    expect(screen.getByText('A visita aceita até 20 pratos.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Adicionar prato' })).not.toBeInTheDocument()
  })

  it('moves the focus when a row is removed', async () => {
    await abrir()
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar prato' }))

    await userEvent.click(screen.getByRole('button', { name: 'Remover prato 1' }))
    expect(nomeDoPrato()).toHaveFocus()
    await userEvent.click(screen.getByRole('button', { name: 'Remover prato 1' }))
    expect(screen.getByRole('button', { name: 'Adicionar prato' })).toHaveFocus()
  })

  it('keeps the dishes when the restaurant changes', async () => {
    await abrirComRestaurante()
    await userEvent.type(nomeDoPrato(), 'Prato')

    await userEvent.click(screen.getByRole('button', { name: 'Trocar' }))

    expect(screen.getByRole('searchbox')).toHaveFocus()
    expect(nomeDoPrato()).toHaveValue('Prato')
  })

  it('sends only once', async () => {
    let responder: (resposta: { status: number; body: unknown }) => void = () => {}
    aoChamar('POST', '/api/visits', () => new Promise((resolver) => (responder = resolver)))
    await abrirComRestaurante()

    await publicar()
    const botao = screen.getByRole('button', { name: 'Publicando…' })
    expect(botao).toHaveAttribute('aria-disabled', 'true')
    await userEvent.click(botao)

    expect(envios()).toHaveLength(1)
    responder({ status: 201, body: { id: 'v1' } })
  })

  it.each([
    [429, {}, 'limite de 10 visitas por hora'],
    [401, undefined, 'Não foi possível confirmar seu login'],
    [413, { detail: 'Visita grande demais' }, 'Visita grande demais'],
    [422, { detail: 'O mesmo prato aparece mais de uma vez na visita' }, 'O mesmo prato aparece'],
    [400, { detail: 'A visita aceita no máximo 20 pratos' }, 'no máximo 20 pratos'],
    [503, {}, 'Não deu para confirmar se a visita foi publicada'],
    [400, { errors: { 'campo.novo': 'Algo sobre um campo novo' } }, 'Algo sobre um campo novo'],
  ])('shows the error %s %j and keeps what was typed', async (status, body, mensagem) => {
    aoChamar('POST', '/api/visits', { status, body })
    await abrirComRestaurante()
    await userEvent.type(comentario(), 'Guardado')

    await publicar()

    expect(await screen.findByRole('alert')).toHaveTextContent(mensagem)
    expect(comentario()).toHaveValue('Guardado')
    expect(envios()).toHaveLength(1)
  })

  it('asks to check the restaurant when the connection drops after sending', async () => {
    aoChamar('POST', '/api/visits', () => Promise.reject(new TypeError('Failed to fetch')))
    await abrirComRestaurante()

    await publicar()

    expect(await screen.findByRole('alert')).toHaveTextContent('Confira na página do restaurante antes de tentar de novo')
    expect(screen.getByRole('link', { name: 'Abrir a página do restaurante em outra aba' })).toHaveAttribute('target', '_blank')
    expect(envios()).toHaveLength(1)
  })

  it('does not send when already offline', async () => {
    await abrirComRestaurante()
    const conexao = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)

    await publicar()

    expect(screen.getByRole('alert')).toHaveTextContent('Confira sua conexão')
    expect(envios()).toEqual([])
    conexao.mockRestore()
  })

  it('puts the field errors of the API next to the right dish', async () => {
    aoChamar('POST', '/api/visits', {
      status: 400,
      body: { errors: { 'dishes[0].score': 'nota ruim', 'dishes[1].name': 'nome ruim', comment: 'comentário ruim', stars: 'estrelas ruins' } },
    })
    await abrirComRestaurante()
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar prato' }))
    await userEvent.type(nomeDoPrato(2), 'A')
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar prato' }))
    await userEvent.type(nomeDoPrato(3), 'B')

    await publicar()

    expect(await screen.findByText('nota ruim')).toBeInTheDocument()
    expect(notaDoPrato(2)).toHaveAttribute('aria-invalid', 'true')
    expect(nomeDoPrato(3)).toHaveAccessibleDescription('nome ruim')
    expect(comentario()).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('estrelas ruins')).toBeInTheDocument()
  })

  it('goes back to the search when the restaurant of the state is gone', async () => {
    aoChamar('GET', '/api/restaurants/{id}', { status: 404, body: {} })
    const { router } = renderRota('/')
    await screen.findByRole('heading', { level: 1, name: /provar hoje/ })

    await router.navigate('/nova-visita', { state: { restaurante: { id: 'r9', nome: 'Sumido' } } })

    expect(await screen.findByText('Esse restaurante não está mais no Tastebook. Escolha outro.')).toBeInTheDocument()
    expect(screen.getByRole('searchbox')).toBeInTheDocument()
  })

  it('brings the restaurant and the dish of the state, without asking to leave', async () => {
    const { router } = renderRota('/')
    await screen.findByRole('heading', { level: 1, name: /provar hoje/ })
    await router.navigate('/nova-visita', {
      state: { restaurante: { id: 'r1', nome: 'Cantina Aurora' }, prato: { id: 'p1', nome: 'Tagliatelle ao ragu' } },
    })

    expect(await screen.findByText('Italiana · Pinheiros')).toBeInTheDocument()
    expect(nomeDoPrato()).toHaveValue('Tagliatelle ao ragu')
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))

    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  it('confirms before leaving with something typed', async () => {
    const { router } = await abrir()
    await userEvent.type(comentario(), 'Rascunho')

    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    const dialogo = within(await screen.findByRole('alertdialog', { name: 'Sair sem publicar?' }))
    await userEvent.click(dialogo.getByRole('button', { name: 'Continuar editando' }))
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(router.state.location.pathname).toBe('/nova-visita')
    expect(comentario()).toHaveValue('Rascunho')

    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: 'Sair' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  })

  async function publicarDevagar() {
    let responder: (resposta: { status: number; body: unknown }) => void = () => {}
    aoChamar('POST', '/api/visits', () => new Promise((resolver) => (responder = resolver)))
    const resultado = await abrirComRestaurante()
    await publicar()
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    await screen.findByRole('alertdialog')
    return { ...resultado, concluir: () => responder({ status: 201, body: { id: 'v1' } }) }
  }

  it('goes to the restaurant when the success arrives with the question open', async () => {
    const { router, concluir } = await publicarDevagar()

    concluir()

    expect(await screen.findByRole('heading', { level: 1, name: 'Cantina Aurora' })).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument())
    expect(router.state.location.pathname).toBe('/r/r1')
  })

  it('stays where the person went when they leave while sending', async () => {
    const { router, concluir } = await publicarDevagar()

    await userEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Sair' }))
    expect(await screen.findByRole('heading', { level: 1, name: /provar hoje/ })).toBeInTheDocument()
    concluir()

    await new Promise((resolver) => setTimeout(resolver, 50))
    expect(router.state.location.pathname).toBe('/')
  })

  it('offers to create only after the suggestions arrive, and forgets the highlighted one', async () => {
    let responder: () => void = () => {}
    aoChamar('GET', '/api/restaurants/{id}/dishes', () => new Promise((resolver) => (responder = () => resolver(paginas([massa])))))
    await abrirComRestaurante()

    await userEvent.type(nomeDoPrato(), 'tag')
    await waitFor(() => expect(api.GET).toHaveBeenCalledWith('/api/restaurants/{id}/dishes', expect.anything()))
    await userEvent.keyboard('{ArrowDown}')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
    responder()

    expect(await screen.findAllByRole('option')).toHaveLength(2)
    expect(nomeDoPrato()).not.toHaveAttribute('aria-activedescendant')
  })

  it.each(['stars', 'restaurantId'])('shows the API error of %s with the restaurant chosen', async (campo) => {
    aoChamar('POST', '/api/visits', { status: 400, body: { errors: { [campo]: 'valor recusado' } } })
    await abrirComRestaurante()

    await publicar()

    expect(await screen.findByText('valor recusado')).toBeInTheDocument()
  })

  it.each(['Continuar editando', 'Escape'])('gives the focus back after "%s"', async (saida) => {
    await abrir()
    await userEvent.type(comentario(), 'Rascunho')
    const voltar = screen.getByRole('button', { name: 'Voltar' })

    await userEvent.click(voltar)
    await screen.findByRole('alertdialog')
    if (saida === 'Escape') {
      await userEvent.keyboard('{Escape}')
    } else {
      await userEvent.click(screen.getByRole('button', { name: saida }))
    }

    await waitFor(() => expect(voltar).toHaveFocus())
  })

  it('gives the focus back to the field when the way out was the browser', async () => {
    const { router } = renderRota('/')
    await screen.findByRole('heading', { level: 1, name: /provar hoje/ })
    await router.navigate('/nova-visita')
    await userEvent.type(await screen.findByRole('textbox', { name: 'Como foi a experiência?' }), 'Rascunho')

    await router.navigate(-1)
    await screen.findByRole('alertdialog')
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(comentario()).toHaveFocus())
  })

  it('says the visit may still be published while it is being sent', async () => {
    await publicarDevagar()

    const dialogo = within(screen.getByRole('alertdialog', { name: 'Sair agora?' }))
    expect(dialogo.getByText(/Se você sair, ela pode ser publicada mesmo assim/)).toBeInTheDocument()
    expect(dialogo.getByRole('button', { name: 'Continuar aqui' })).toBeInTheDocument()
  })

  it.each([
    ['the general alert', {}, () => screen.getByRole('alert')],
    ['the field with error', { errors: { comment: 'ruim' } }, () => comentario()],
  ])('goes back to the usual question after a failure and then focuses %s', async (_nome, body, destino) => {
    let responder: () => void = () => {}
    aoChamar('POST', '/api/visits', () => new Promise((resolver) => (responder = () => resolver({ status: 400, body }))))
    await abrirComRestaurante()
    await publicar()
    await userEvent.click(screen.getByRole('button', { name: 'Voltar' }))
    await screen.findByRole('alertdialog', { name: 'Sair agora?' })

    responder()
    await screen.findByRole('alertdialog', { name: 'Sair sem publicar?' })
    await userEvent.click(screen.getByRole('button', { name: 'Continuar editando' }))

    await waitFor(() => expect(destino()).toHaveFocus())
  })

  it('starts from the first option after Escape', async () => {
    await abrirComRestaurante()
    await userEvent.type(nomeDoPrato(), 'tag')
    await screen.findAllByRole('option')

    await userEvent.keyboard('{ArrowDown}{ArrowDown}{Escape}{ArrowDown}')

    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true')
  })

  it.each([
    ['the answer is incomplete', { status: 200, body: { items: [massa], page: 0, size: 20, totalItems: 30, totalPages: 2 } }],
    ['the search fails', { status: 503, body: {} }],
  ])('offers to use the name, not to create it, when %s', async (_nome, resposta) => {
    aoChamar('GET', '/api/restaurants/{id}/dishes', resposta)
    await abrirComRestaurante()

    await userEvent.type(nomeDoPrato(), 'Sushi')

    expect(await screen.findByRole('option', { name: 'Usar “Sushi”' })).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Cadastrar/ })).not.toBeInTheDocument()
  })

  it('closes the suggestions when the focus goes to the remove button of another row', async () => {
    await abrirComRestaurante()
    await userEvent.click(screen.getByRole('button', { name: 'Adicionar prato' }))
    await userEvent.type(nomeDoPrato(2), 'tag')
    await screen.findAllByRole('option')

    await userEvent.tab({ shift: true })

    expect(screen.getByRole('button', { name: 'Remover prato 1' })).toHaveFocus()
    expect(screen.queryByRole('option')).not.toBeInTheDocument()
  })

  it.each([
    ['stars', () => screen.getByRole('radio', { name: '4 estrelas' })],
    ['restaurantId', () => screen.getByRole('button', { name: 'Trocar' })],
  ])('takes the focus to the control of the %s error', async (campo, controle) => {
    aoChamar('POST', '/api/visits', { status: 400, body: { errors: { [campo]: 'valor recusado' } } })
    await abrirComRestaurante()

    await publicar()

    await waitFor(() => expect(controle()).toHaveFocus())
    expect(controle()).toHaveAccessibleDescription('valor recusado')
  })

  it('goes to the first section when the element of before is gone', async () => {
    const { router } = await abrir()
    await userEvent.type(comentario(), 'Rascunho')
    const passageiro = document.body.appendChild(document.createElement('button'))
    passageiro.focus()
    await router.navigate('/')
    await screen.findByRole('alertdialog')
    passageiro.remove()

    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(screen.getByRole('heading', { level: 2, name: 'Onde você comeu?' })).toHaveFocus())
  })

  it.each(['{Tab}', 'blur'])('forgets the highlighted option when the list closes by %s', async (saida) => {
    await abrirComRestaurante()
    await userEvent.type(nomeDoPrato(), 'tag')
    await screen.findAllByRole('option')
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')

    if (saida === 'blur') {
      await userEvent.click(screen.getByRole('heading', { level: 1 }))
    } else {
      await userEvent.tab()
    }
    await userEvent.click(nomeDoPrato())
    await userEvent.keyboard('{ArrowDown}')

    expect(screen.getAllByRole('option')[0]).toHaveAttribute('aria-selected', 'true')
  })

  it('keeps the list open when the press is on its margin', async () => {
    await abrirComRestaurante()
    await userEvent.type(nomeDoPrato(), 'tag')
    await screen.findAllByRole('option')

    await userEvent.click(screen.getByRole('listbox', { name: 'Sugestões para o prato 1' }))

    expect(nomeDoPrato()).toHaveFocus()
    expect(screen.getAllByRole('option')).toHaveLength(2)
  })

  it('returns to the last focused field when the button does not take the focus', async () => {
    await abrir()
    await userEvent.type(comentario(), 'Rascunho')
    act(() => comentario().blur())

    act(() => screen.getByRole('button', { name: 'Voltar' }).click())
    await screen.findByRole('alertdialog')
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(comentario()).toHaveFocus())
  })

  it('closes the suggestions when a press ends in a drag', async () => {
    await abrirComRestaurante()
    await userEvent.type(nomeDoPrato(), 'tag')
    await screen.findAllByRole('option')

    act(() => {
      fireEvent.mouseDown(document.body)
      nomeDoPrato().blur()
    })
    expect(screen.getAllByRole('option')).toHaveLength(2)
    fireEvent.dragEnd(document.body)

    await waitFor(() => expect(screen.queryByRole('option')).not.toBeInTheDocument())
  })

  it('gives the focus back to the field after a second browser back with the question open', async () => {
    const { router } = renderRota('/')
    await screen.findByRole('heading', { level: 1, name: /provar hoje/ })
    await act(() => router.navigate('/nova-visita'))
    await userEvent.type(await screen.findByRole('textbox', { name: 'Como foi a experiência?' }), 'Rascunho')

    await act(() => router.navigate(-1))
    await screen.findByRole('alertdialog')
    await act(() => router.navigate(-1))
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(comentario()).toHaveFocus())
  })
})

describe('"Tentar de novo" of the restaurant choice by keyboard', () => {
  it('leaves the focus on the title of the question', async () => {
    aoChamar('GET', '/api/restaurants', { status: 503, body: {} })
    await abrir()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }), 'cant')
    const botao = await screen.findByRole('button', { name: 'Tentar de novo' })
    aoChamar('GET', '/api/restaurants', { status: 200, body: { items: [], totalPages: 0 } })

    botao.focus()
    await userEvent.keyboard('{Enter}')

    expect(await screen.findByText('Nenhum restaurante encontrado. Confira o nome.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Onde você comeu?' })).toHaveFocus()
  })

  it('does not send the form by "Tentar de novo" or "Mostrar mais"', async () => {
    aoChamar('GET', '/api/restaurants', { status: 503, body: {} })
    await abrir()
    await userEvent.type(screen.getByRole('searchbox', { name: 'Busque pelo nome ou bairro' }), 'cant')
    const tentar = await screen.findByRole('button', { name: 'Tentar de novo' })
    aoChamar('GET', '/api/restaurants', { status: 200, body: { items: [{ id: 'r1', name: 'Cantina Aurora' }], page: 0, totalPages: 2 } })

    await userEvent.click(tentar)
    await userEvent.click(await screen.findByRole('button', { name: 'Mostrar mais' }))

    expect(screen.queryByText('Escolha um restaurante.')).not.toBeInTheDocument()
  })
})
