import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, api, limparApi, type Chamada } from '@/test/apiMock'
import { naoEncontrado, palmas, perfilDaAna, portoNacional } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

const ocupados = ['ana']

async function abrirCadastro() {
  const resultado = renderRota('/cadastro')
  await screen.findByRole('heading', { level: 1, name: 'Complete seu perfil' })
  return resultado
}

describe('CadastroForm', () => {
  beforeEach(() => {
    limparApi()
    prepararSessao(sessaoFalsa)
    aoChamar('GET', '/api/me', naoEncontrado)
    aoChamar('GET', '/api/profiles/username-availability', ({ params }: Chamada) => ({
      status: 200,
      body: { available: !ocupados.includes(String(params?.query?.username)) },
    }))
    aoChamar('GET', '/api/cities', ({ params }: Chamada) => ({
      status: 200,
      body: { items: String(params?.query?.q).startsWith('pa') ? [palmas] : [palmas, portoNacional], page: 0, size: 10 },
    }))
  })

  it('says when the username is free, lowercasing what is typed', async () => {
    const user = userEvent.setup()
    await abrirCadastro()

    const campo = screen.getByLabelText('@usuário')
    await user.type(campo, 'Ana.Silva')

    expect(campo).toHaveValue('ana.silva')
    expect(await screen.findByText('@ana.silva está livre.')).toBeInTheDocument()
    expect(campo).not.toHaveAttribute('aria-invalid')
  })

  it('marks a username that is already taken', async () => {
    const user = userEvent.setup()
    await abrirCadastro()

    const campo = screen.getByLabelText('@usuário')
    await user.type(campo, 'ana')

    await waitFor(() => expect(campo).toHaveAttribute('aria-invalid', 'true'))
    expect(campo).toHaveAccessibleDescription(expect.stringContaining('Esse @usuário já está em uso. Tente outro.'))
  })

  it('does not check a username with an invalid format', async () => {
    const user = userEvent.setup()
    await abrirCadastro()

    await user.type(screen.getByLabelText('@usuário'), 'a-b')
    await user.tab()

    expect(screen.getByLabelText('@usuário')).toHaveAccessibleDescription(
      expect.stringContaining('Use de 3 a 30 caracteres: letras minúsculas, números, _ e ponto.'),
    )
    expect(api.GET).not.toHaveBeenCalledWith('/api/profiles/username-availability', expect.anything())
  })

  it('searches cities from two letters and picks one with the keyboard', async () => {
    const user = userEvent.setup()
    await abrirCadastro()

    const cidade = screen.getByRole('combobox', { name: 'Cidade' })
    await user.type(cidade, 'p')
    expect(screen.queryByRole('option')).not.toBeInTheDocument()

    await user.type(cidade, 'o')
    expect(await screen.findByRole('option', { name: 'Porto Nacional, TO' })).toBeInTheDocument()
    expect(cidade).toHaveAttribute('aria-expanded', 'true')

    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(screen.getByRole('option', { name: 'Porto Nacional, TO' })).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{Enter}')

    expect(cidade).toHaveValue('Porto Nacional, TO')
    expect(cidade).toHaveAttribute('aria-expanded', 'false')
  })

  it('creates the profile and opens it', async () => {
    let enviado: unknown
    aoChamar('POST', '/api/me', ({ body }: Chamada) => {
      enviado = body
      return { status: 201, body: { ...perfilDaAna, avatarColor: 2 } }
    })
    const user = userEvent.setup()
    const { router } = await abrirCadastro()

    await user.type(screen.getByLabelText('@usuário'), 'ana.silva')
    await user.type(screen.getByLabelText('Nome'), '  Ana Silva ')
    await user.type(screen.getByRole('combobox', { name: 'Cidade' }), 'pal')
    await user.click(await screen.findByRole('option', { name: 'Palmas, TO' }))
    await user.click(screen.getByRole('radio', { name: 'Sálvia' }))
    await user.click(screen.getByRole('button', { name: 'Criar perfil' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Silva' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/perfil')
    expect(enviado).toEqual({ username: 'ana.silva', displayName: 'Ana Silva', cityId: palmas.id, avatarColor: 2 })
  })

  it('blocks sending while a typed city was not picked', async () => {
    const user = userEvent.setup()
    await abrirCadastro()

    await user.type(screen.getByLabelText('@usuário'), 'ana.silva')
    await user.type(screen.getByLabelText('Nome'), 'Ana Silva')
    await user.type(screen.getByRole('combobox', { name: 'Cidade' }), 'xy')
    await user.click(screen.getByRole('button', { name: 'Criar perfil' }))

    const cidade = screen.getByRole('combobox', { name: 'Cidade' })
    expect(cidade).toHaveFocus()
    expect(cidade).toHaveAccessibleDescription(expect.stringContaining('Escolha uma cidade da lista ou apague o texto.'))
    expect(api.POST).not.toHaveBeenCalled()
  })

  it('shows the API field errors under the right fields', async () => {
    aoChamar('POST', '/api/me', {
      status: 400,
      body: { title: 'Requisição inválida', detail: 'Campos inválidos', errors: { displayName: 'tamanho deve ser entre 0 e 60' } },
    })
    const user = userEvent.setup()
    await abrirCadastro()

    await user.type(screen.getByLabelText('@usuário'), 'ana.silva')
    await user.type(screen.getByLabelText('Nome'), 'Ana Silva')
    await user.click(screen.getByRole('button', { name: 'Criar perfil' }))

    await waitFor(() =>
      expect(screen.getByLabelText('Nome')).toHaveAccessibleDescription(expect.stringContaining('tamanho deve ser entre 0 e 60')),
    )
  })

  it('puts a username conflict on the username field', async () => {
    aoChamar('POST', '/api/me', { status: 409, body: { title: 'Conflito com o estado atual', detail: '@usuário já está em uso' } })
    const user = userEvent.setup()
    await abrirCadastro()

    await user.type(screen.getByLabelText('@usuário'), 'ana.silva')
    await user.type(screen.getByLabelText('Nome'), 'Ana Silva')
    await user.click(screen.getByRole('button', { name: 'Criar perfil' }))

    const campo = screen.getByLabelText('@usuário')
    await waitFor(() => expect(campo).toHaveAccessibleDescription(expect.stringContaining('@usuário já está em uso')))
    expect(campo).toHaveFocus()
  })

  it('asks to wait when the API limits the writes', async () => {
    aoChamar('POST', '/api/me', { status: 429, body: { title: 'Limite de requisições atingido', detail: 'Muitas escritas' } })
    const user = userEvent.setup()
    await abrirCadastro()

    await user.type(screen.getByLabelText('@usuário'), 'ana.silva')
    await user.type(screen.getByLabelText('Nome'), 'Ana Silva')
    await user.click(screen.getByRole('button', { name: 'Criar perfil' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Muitas tentativas em pouco tempo. Espere um pouco e tente de novo.')
    expect(screen.getByRole('button', { name: 'Criar perfil' })).toBeEnabled()
  })

  it('keeps the profile data for the next screen after creating it', async () => {
    aoChamar('POST', '/api/me', { status: 201, body: perfilDaAna })
    const user = userEvent.setup()
    const { queryClient } = await abrirCadastro()

    await user.type(screen.getByLabelText('@usuário'), 'ana.silva')
    await user.type(screen.getByLabelText('Nome'), 'Ana Silva')
    await user.click(screen.getByRole('button', { name: 'Criar perfil' }))

    await waitFor(() => expect(queryClient.getQueryData(['contas', 'me'])).toEqual(perfilDaAna))
  })
})
