import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { limparApi } from '@/test/apiMock'
import { renderRota } from '@/test/renderRota'
import { prepararSessao, supabase } from '@/test/supabaseMock'

vi.mock('@/lib/supabase', () => import('@/test/supabaseMock'))
vi.mock('@/lib/api', () => import('@/test/apiMock'))

describe('EntrarComGoogle', () => {
  beforeEach(() => {
    limparApi()
    prepararSessao(null)
    sessionStorage.clear()
  })

  it('starts the Google sign in returning to the login page', async () => {
    const user = userEvent.setup()
    renderRota('/entrar')

    await user.click(await screen.findByRole('button', { name: 'Continuar com Google' }))

    await waitFor(() =>
      expect(supabase.auth.signInWithOAuth).toHaveBeenCalledWith({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/entrar` },
      }),
    )
    expect(screen.getByRole('button', { name: 'Abrindo o Google…' })).toBeDisabled()
  })

  it('explains when the person cancels on Google', async () => {
    renderRota('/entrar?error=access_denied&error_description=cancelado')

    expect(await screen.findByRole('alert')).toHaveTextContent('O login com o Google foi cancelado')
  })

  it('shows a generic message for other errors on the way back', async () => {
    renderRota('/entrar?error=server_error')

    expect(await screen.findByRole('alert')).toHaveTextContent('Não foi possível entrar com o Google')
  })
})
