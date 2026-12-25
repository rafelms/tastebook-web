import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, test } from 'vitest'
import { BottomNav } from './BottomNav'

function abrir(rota: string) {
  render(
    <MemoryRouter initialEntries={[rota]}>
      <BottomNav />
    </MemoryRouter>,
  )
  return screen.getByRole('navigation', { name: 'Principal' })
}

describe('BottomNav', () => {
  test('holds four tabs with a visible label and "Nova visita" apart, after them', () => {
    const barra = abrir('/')

    const abas = within(within(barra).getByRole('list')).getAllByRole('link')
    expect(abas.map((aba) => aba.textContent)).toEqual(['Início', 'Mapa', 'Ranking', 'Perfil'])
    for (const aba of abas) {
      expect(within(aba).getByText(aba.textContent ?? '')).not.toHaveClass('sr-only')
    }
    const nova = within(barra).getByRole('link', { name: 'Nova visita' })
    expect(within(barra).getByRole('list')).not.toContainElement(nova)
    expect(within(barra).getAllByRole('link').at(-1)).toBe(nova)
    expect(nova).toHaveAttribute('href', '/nova-visita')
  })

  test.each([
    ['/', 'Início'],
    ['/mapa', 'Mapa'],
    ['/ranking', 'Ranking'],
    ['/perfil', 'Perfil'],
  ])('marks only the tab of %s as the current page', (rota, nome) => {
    const barra = abrir(rota)

    const atuais = within(barra)
      .getAllByRole('link')
      .filter((link) => link.getAttribute('aria-current') === 'page')
    expect(atuais).toEqual([within(barra).getByRole('link', { name: nome })])
  })
})
