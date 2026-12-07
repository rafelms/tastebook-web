import { render, screen } from '@testing-library/react'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { describe, expect, it } from 'vitest'
import { routes } from './router'

function renderAt(path: string) {
  render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />)
}

describe('routes', () => {
  it('shows the home page at /', () => {
    renderAt('/')
    expect(screen.getByRole('heading', { level: 1, name: 'O que vamos provar hoje?' })).toBeInTheDocument()
  })

  it('marks the current page in the main navigation', () => {
    renderAt('/ranking')
    expect(screen.getByRole('heading', { level: 1, name: 'Ranking' })).toBeInTheDocument()
    const atuais = screen.getAllByRole('link', { current: 'page' })
    expect(atuais.length).toBeGreaterThan(0)
    atuais.forEach((link) => expect(link).toHaveAttribute('href', '/ranking'))
  })

  it('shows the not found page for unknown paths', () => {
    renderAt('/nao-existe')
    expect(screen.getByRole('heading', { name: 'Página não encontrada' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Voltar para o início' })).toHaveAttribute('href', '/')
  })
})
