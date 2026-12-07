import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { FeedPostCard } from './FeedPostCard'
import type { FeedPost } from './types'

const post: FeedPost = {
  id: 'p1',
  autor: 'Ana Ribeiro',
  restaurante: 'Cantina da Orla',
  bairro: 'Graciosa',
  quando: 'há 2 h',
  nota: 4,
  pratos: [{ nome: 'Tucunaré', nota: 9.5 }],
  comentario: 'Muito bom.',
  curtidas: 3,
  capa: 'brasa',
}

describe('FeedPostCard', () => {
  it('shows the visit with the dish score in Brazilian format', () => {
    render(<FeedPostCard post={post} />)
    expect(screen.getByRole('article', { name: /Ana Ribeiro comeu em Cantina da Orla/ })).toBeInTheDocument()
    expect(screen.getByText('Nota 4 de 5')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Pratos avaliados' })).toHaveTextContent('Tucunaré 9,5')
  })

  it('toggles like and want to go', async () => {
    const user = userEvent.setup()
    render(<FeedPostCard post={post} />)
    const curtir = screen.getByRole('button', { name: /Curtir/ })
    const queroIr = screen.getByRole('button', { name: 'Quero ir' })

    await user.click(curtir)
    expect(curtir).toHaveAttribute('aria-pressed', 'true')
    expect(curtir).toHaveTextContent('4')

    await user.click(queroIr)
    expect(queroIr).toHaveAttribute('aria-pressed', 'true')
  })
})
