import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { MostrarMais } from './mostrar-mais'

const rolar = vi.fn()

function cena(erro: string | undefined, ocorrencia = 1) {
  return (
    <MostrarMais
      temMais
      carregando={false}
      erro={erro}
      ocorrenciaDoErro={ocorrencia}
      quantidade={3}
      listaRef={createRef()}
      tituloRef={createRef()}
      onCarregar={() => {}}
    />
  )
}

afterEach(() => rolar.mockReset())

describe('MostrarMais', () => {
  it('does not scroll to an error that was there when it mounted', () => {
    Element.prototype.scrollIntoView = rolar

    render(cena('Falhou'))

    expect(rolar).not.toHaveBeenCalled()
    expect(document.body).toHaveFocus()
  })

  it('scrolls to the error that follows a press', async () => {
    Element.prototype.scrollIntoView = rolar
    const tela = render(cena(undefined))

    await userEvent.click(screen.getByRole('button', { name: 'Mostrar mais' }))
    tela.rerender(cena('Falhou', 2))

    expect(rolar).toHaveBeenCalled()
  })
})
