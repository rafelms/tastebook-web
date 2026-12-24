import { act, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { aoChamar, limparApi, type Chamada } from '@/test/apiMock'
import { perfilDaAna, perfilDoBruno } from '@/test/perfis'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, sessaoFalsa } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

describe('PerfilPublico', () => {
  beforeEach(() => {
    limparApi()
    prepararSessao(sessaoFalsa)
    aoChamar('GET', '/api/me', { status: 200, body: perfilDaAna })
    aoChamar('GET', '/api/profiles/{username}', ({ params }: Chamada) =>
      params?.path?.username === 'bruno'
        ? { status: 200, body: perfilDoBruno }
        : { status: 404, body: { title: 'Recurso não encontrado', detail: 'Perfil não encontrado' } },
    )
  })

  it("shows another person's profile without edit actions", async () => {
    renderRota('/u/bruno')

    expect(await screen.findByRole('heading', { level: 1, name: 'Bruno Costa' })).toBeInTheDocument()
    expect(screen.getByText('@bruno')).toBeInTheDocument()
    expect(screen.getByText('seguidor')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Editar perfil' })).not.toBeInTheDocument()
  })

  it('says when the profile does not exist', async () => {
    renderRota('/u/ninguem')

    expect(await screen.findByRole('heading', { level: 1, name: 'Perfil não encontrado' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar para o início' })).toHaveAttribute('href', '/')
  })

  it('opens my own profile page for my username', async () => {
    const { router } = renderRota('/u/ana.silva')

    expect(await screen.findByRole('button', { name: 'Editar perfil' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/perfil')
  })

  it.each([
    [404, 'Perfil não encontrado'],
    [503, 'Bruno Costa'],
  ])('after a %s on refresh shows "%s"', async (status, titulo) => {
    const { queryClient } = renderRota('/u/bruno')
    await screen.findByRole('heading', { level: 1, name: 'Bruno Costa' })
    aoChamar('GET', '/api/profiles/{username}', { status, body: { title: 'Erro', status } })

    await act(() => queryClient.refetchQueries({ queryKey: ['contas', 'perfil', 'bruno'] }))

    await waitFor(() => expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(titulo))
    expect(queryClient.getQueryState(['contas', 'perfil', 'bruno'])?.status).toBe('error')
  })
})
