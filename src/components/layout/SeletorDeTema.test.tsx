import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { chaveDoTema } from '@/lib/tema'
import { SeletorDeTema } from './SeletorDeTema'

const raiz = document.documentElement

describe('SeletorDeTema', () => {
  beforeEach(() => {
    localStorage.clear()
    raiz.className = ''
    delete raiz.dataset.tema
    vi.stubGlobal('matchMedia', () => ({ matches: true }))
  })

  afterEach(() => vi.unstubAllGlobals())

  it('starts on the light theme inside the "Aparência" group', () => {
    render(<SeletorDeTema />)

    expect(screen.getByRole('group', { name: 'Aparência' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked()
  })

  it.each([
    ['Escuro', 'escuro', true],
    ['Seguir o sistema', 'sistema', true],
    ['Claro', 'claro', false],
  ])('applies %s at once and keeps it', async (rotulo, valor, escuro) => {
    localStorage.setItem(chaveDoTema, valor === 'claro' ? 'escuro' : 'claro')
    render(<SeletorDeTema />)

    await userEvent.click(screen.getByRole('radio', { name: rotulo }))

    expect(screen.getByRole('radio', { name: rotulo })).toBeChecked()
    expect(raiz.classList.contains('dark')).toBe(escuro)
    expect(localStorage.getItem(chaveDoTema)).toBe(valor)

    cleanup()
    render(<SeletorDeTema />)
    expect(screen.getByRole('radio', { name: rotulo })).toBeChecked()
  })

  it('can be changed with the keyboard', async () => {
    const user = userEvent.setup()
    render(<SeletorDeTema />)

    await user.tab()
    await user.keyboard('{ArrowDown}')

    expect(screen.getByRole('radio', { name: 'Escuro' })).toBeChecked()
    expect(raiz).toHaveClass('dark')
  })
})
