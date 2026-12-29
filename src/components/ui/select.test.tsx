import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'

const opcoes = [
  { value: '1', name: 'Árabe' },
  { value: '2', name: 'Italiana' },
  { value: '3', name: 'Japonesa' },
]

function Campo({ aoEscolher = () => {} }: { aoEscolher?: (valor: string) => void }) {
  const [valor, setValor] = useState('')
  return (
    <>
      <label htmlFor="comida">Tipo de comida</label>
      <Select
        value={valor}
        onValueChange={(proximo) => {
          setValor(proximo)
          aoEscolher(proximo)
        }}
      >
        <SelectTrigger id="comida">
          <SelectValue placeholder="Escolha" />
        </SelectTrigger>
        <SelectContent>
          {opcoes.map((opcao) => (
            <SelectItem key={opcao.value} value={opcao.value}>
              {opcao.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </>
  )
}

describe('Select', () => {
  it('lists the options in the given order, without the placeholder as an option', async () => {
    render(<Campo />)

    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))

    const nomes = (await screen.findAllByRole('option')).map((opcao) => opcao.textContent)
    expect(nomes).toEqual(['Árabe', 'Italiana', 'Japonesa'])
  })

  it('shows the placeholder while nothing is chosen', () => {
    render(<Campo />)

    expect(screen.getByRole('combobox', { name: 'Tipo de comida' })).toHaveTextContent('Escolha')
  })

  it('opens with the keyboard, moves with the arrows and chooses with Enter', async () => {
    const aoEscolher = vi.fn()
    render(<Campo aoEscolher={aoEscolher} />)
    const campo = screen.getByRole('combobox', { name: 'Tipo de comida' })

    campo.focus()
    await userEvent.keyboard('{Enter}')
    await userEvent.keyboard('{ArrowDown}')
    await waitFor(() => expect(screen.getByRole('option', { name: 'Italiana' })).toHaveFocus())
    await userEvent.keyboard('{Enter}')

    expect(aoEscolher).toHaveBeenCalledWith('2')
    expect(campo).toHaveTextContent('Italiana')
    await waitFor(() => expect(campo).toHaveFocus())
  })

  it('closes with Escape and gives the focus back to the field', async () => {
    render(<Campo />)
    const campo = screen.getByRole('combobox', { name: 'Tipo de comida' })

    await userEvent.click(campo)
    expect(await screen.findByRole('listbox')).toBeInTheDocument()
    await userEvent.keyboard('{Escape}')

    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(campo).toHaveFocus()
    expect(campo).toHaveTextContent('Escolha')
  })

  it('marks the chosen option with aria-selected', async () => {
    render(<Campo />)

    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))
    await userEvent.click(await screen.findByRole('option', { name: 'Japonesa' }))
    await userEvent.click(screen.getByRole('combobox', { name: 'Tipo de comida' }))

    expect(await screen.findByRole('option', { name: 'Japonesa' })).toHaveAttribute('aria-selected', 'true')
  })
})
