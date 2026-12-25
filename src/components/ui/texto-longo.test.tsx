import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { TextoLongo } from './texto-longo'

function abrir(id: string, altura: number) {
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(altura)
  const elemento = <TextoLongo id={id} texto={'Primeira linha\nSegunda linha'} de="Bia Lopes" />
  return render(<RouterProvider router={createMemoryRouter([{ path: '/', element: elemento }])} />)
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('TextoLongo', () => {
  it('has no button when the text fits in six lines', () => {
    abrir('curto', 144)

    expect(screen.getByText(/Primeira linha/)).toHaveClass('line-clamp-6', 'whitespace-pre-line')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })

  it('opens and closes a cut text, naming whose it is', async () => {
    abrir('longo', 168)
    const botao = screen.getByRole('button', { name: 'Ver mais do comentário de Bia Lopes' })
    expect(botao).toHaveAttribute('aria-expanded', 'false')

    await userEvent.click(botao)
    expect(botao).toHaveAccessibleName('Ver menos do comentário de Bia Lopes')
    expect(botao).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByText(/Primeira linha/)).not.toHaveClass('line-clamp-6')

    await userEvent.click(botao)
    expect(screen.getByText(/Primeira linha/)).toHaveClass('line-clamp-6')
  })

  it('shows and hides the button as the width changes', () => {
    let mudarLargura = () => {}
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private readonly medir: () => void
        constructor(medir: () => void) {
          this.medir = medir
        }
        observe() {
          mudarLargura = this.medir
        }
        disconnect() {}
      },
    )
    abrir('girar', 144)
    const altura = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get')

    altura.mockReturnValue(168)
    act(() => mudarLargura())
    expect(screen.getByRole('button', { name: 'Ver mais do comentário de Bia Lopes' })).toBeInTheDocument()

    altura.mockReturnValue(144)
    act(() => mudarLargura())
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})
