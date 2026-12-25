import { onlineManager } from '@tanstack/react-query'
import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, api, limparApi, type Chamada } from '@/test/apiMock'
import { escolherTema, lerTema } from '@/lib/tema'
import { perfilDaAna, portoNacional } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa, supabase } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

async function abrirPerfil() {
  const resultado = renderRota('/perfil')
  await screen.findByRole('heading', { level: 1, name: 'Ana Silva' })
  return resultado
}

describe('MeuPerfil', () => {
  afterEach(() => {
    onlineManager.setOnline(true)
    escolherTema('claro')
  })

  beforeEach(() => {
    limparApi()
    prepararSessao(sessaoFalsa)
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
    aoChamar('GET', '/api/cities', { status: 200, body: { items: [portoNacional], page: 0, size: 10 } })
  })

  it('shows name, username, city and follow counts', async () => {
    await abrirPerfil()

    expect(screen.getByText('@ana.silva')).toBeInTheDocument()
    expect(screen.getByText('Palmas, TO')).toBeInTheDocument()
    expect(screen.getByText('seguidores').nextSibling).toHaveTextContent('12')
    expect(screen.getByText('seguindo').nextSibling).toHaveTextContent('1')
  })

  it('edits only the changed fields and confirms', async () => {
    let enviado: unknown
    aoChamar('PATCH', '/api/me', ({ body }: Chamada) => {
      enviado = body
      return { status: 200, body: { ...perfilDaAna, displayName: 'Ana Maria Silva', city: undefined } }
    })
    const user = userEvent.setup()
    await abrirPerfil()

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Editar perfil' })).toHaveFocus()

    const nome = screen.getByLabelText('Nome')
    await user.clear(nome)
    await user.type(nome, 'Ana Maria Silva')
    await user.click(screen.getByRole('button', { name: 'Limpar cidade' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Ana Maria Silva' })).toBeInTheDocument()
    expect(enviado).toEqual({ displayName: 'Ana Maria Silva', cityId: 0 })
    expect(screen.getByRole('status')).toHaveTextContent('Perfil atualizado.')
    expect(screen.queryByText('Palmas, TO')).not.toBeInTheDocument()
  })

  it('sends a pasted tab in the name as a space when editing', async () => {
    let enviado: unknown
    aoChamar('PATCH', '/api/me', ({ body }: Chamada) => {
      enviado = body
      return { status: 200, body: { ...perfilDaAna, displayName: 'Ana Lima' } }
    })
    const user = userEvent.setup()
    await abrirPerfil()

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }))
    const nome = screen.getByLabelText('Nome')
    await user.clear(nome)
    await user.paste('Ana\tLima')
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(enviado).toEqual({ displayName: 'Ana Lima' }))
  })

  it('searches the city with a pasted tab as a space when editing', async () => {
    const user = userEvent.setup()
    await abrirPerfil()

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }))
    const cidade = screen.getByRole('combobox', { name: 'Cidade' })
    await user.clear(cidade)
    await user.paste('São\tPaulo')

    await waitFor(() => expect(api.GET).toHaveBeenCalledWith('/api/cities', { params: { query: expect.objectContaining({ q: 'São Paulo' }) } }))
  })

  it('saves nothing when the form is sent unchanged', async () => {
    const user = userEvent.setup()
    await abrirPerfil()

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(screen.queryByRole('heading', { name: 'Editar perfil' })).not.toBeInTheDocument()
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('changes the city and the avatar color', async () => {
    let enviado: unknown
    aoChamar('PATCH', '/api/me', ({ body }: Chamada) => {
      enviado = body
      return { status: 200, body: { ...perfilDaAna, city: portoNacional, avatarColor: 0 } }
    })
    const user = userEvent.setup()
    await abrirPerfil()

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }))
    const cidade = screen.getByRole('combobox', { name: 'Cidade' })
    await user.clear(cidade)
    await user.type(cidade, 'po')
    await user.click(await screen.findByRole('option', { name: 'Porto Nacional, TO' }))
    await user.click(screen.getByRole('radio', { name: 'Brasa' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByText('Porto Nacional, TO')).toBeInTheDocument()
    expect(enviado).toEqual({ cityId: portoNacional.id, avatarColor: 0 })
  })

  it('shows an API error and keeps the form open', async () => {
    aoChamar('PATCH', '/api/me', { status: 422, body: { title: 'Regra de negócio violada', detail: 'Cidade não encontrada' } })
    const user = userEvent.setup()
    await abrirPerfil()

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }))
    await user.click(screen.getByRole('radio', { name: 'Oliva' }))
    await user.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() =>
      expect(screen.getByRole('combobox', { name: 'Cidade' })).toHaveAccessibleDescription(
        expect.stringContaining('Cidade não encontrada'),
      ),
    )
    expect(screen.getByRole('button', { name: 'Salvar' })).toBeEnabled()
  })

  it('closes the form without calling the API when nothing changed', async () => {
    const user = userEvent.setup()
    await abrirPerfil()

    await user.click(screen.getByRole('button', { name: 'Editar perfil' }))
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    expect(screen.queryByRole('heading', { name: 'Editar perfil' })).not.toBeInTheDocument()
    await waitFor(() => expect(screen.getByRole('button', { name: 'Editar perfil' })).toHaveFocus())
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('signs out and goes to /entrar', async () => {
    const user = userEvent.setup()
    const { router } = await abrirPerfil()

    await user.click(screen.getByRole('button', { name: 'Sair' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Bom te ver de novo' })).toBeInTheDocument()
    expect(supabase.auth.signOut).toHaveBeenCalledWith({ scope: 'local' })
    expect(router.state.location.pathname).toBe('/entrar')
  })

  it('keeps the chosen theme after signing out', async () => {
    await abrirPerfil()
    await userEvent.click(screen.getByRole('radio', { name: 'Escuro' }))

    await userEvent.click(screen.getByRole('button', { name: 'Sair' }))
    await screen.findByRole('heading', { level: 1, name: 'Bom te ver de novo' })

    expect(lerTema()).toBe('escuro')
    expect(document.documentElement).toHaveClass('dark')
  })

  it.each([
    ['a typed city that was not picked', 'Cidade', 'po'],
    ['an empty name', 'Nome', ''],
  ])('does not save with %s and focuses the field', async (_caso, rotulo, texto) => {
    await abrirPerfil()
    await userEvent.click(screen.getByRole('button', { name: 'Editar perfil' }))
    const campo = screen.getByLabelText(rotulo, { exact: true })
    await userEvent.clear(campo)
    if (texto) {
      await userEvent.type(campo, texto)
    }

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    await waitFor(() => expect(campo).toHaveFocus())
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(api.PATCH).not.toHaveBeenCalled()
  })

  it('says at once that there is no connection and does not send the edit later', async () => {
    api.PATCH.mockClear()
    aoChamar('PATCH', '/api/me', () => Promise.reject(new TypeError('Failed to fetch')))
    await abrirPerfil()
    await userEvent.click(screen.getByRole('button', { name: 'Editar perfil' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Oliva' }))
    act(() => onlineManager.setOnline(false))

    await userEvent.click(screen.getByRole('button', { name: 'Salvar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Confira sua conexão')
    await act(async () => onlineManager.setOnline(true))
    expect(api.PATCH).toHaveBeenCalledTimes(1)
  })
})

describe('MeuPerfil while saving', () => {
  beforeEach(() => {
    limparApi()
    prepararSessao(sessaoFalsa)
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
  })

  it('sends only once and keeps the focus on "Salvar" after an error', async () => {
    let liberar = () => {}
    aoChamar(
      'PATCH',
      '/api/me',
      () =>
        new Promise((resolver) => {
          liberar = () => resolver({ status: 503, body: {} })
        }),
    )
    await abrirPerfil()
    await userEvent.click(screen.getByRole('button', { name: 'Editar perfil' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Oliva' }))
    const salvar = screen.getByRole('button', { name: 'Salvar' })

    act(() => {
      salvar.focus()
      salvar.click()
      salvar.click()
    })
    await waitFor(() => expect(salvar).toHaveAttribute('aria-disabled', 'true'))
    expect(salvar).not.toBeDisabled()
    await userEvent.click(salvar)
    await act(async () => liberar())

    await screen.findByRole('alert')
    expect(api.PATCH).toHaveBeenCalledTimes(1)
    expect(salvar).toHaveFocus()
  })
})
