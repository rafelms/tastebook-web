import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { avatarCores, tomDoAvatar } from '@/components/ui/avatar-cores'
import { TopoColorido } from './TopoColorido'

describe('TopoColorido', () => {
  test('hides the big mark from screen readers and keeps the content', () => {
    render(
      <TopoColorido>
        <h1>Início</h1>
      </TopoColorido>,
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Início' })).toBeInTheDocument()
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(document.querySelector('[data-slot="forma-do-topo"]')).toHaveAttribute('aria-hidden', 'true')
  })

  test.each(avatarCores.map((cor, indice) => [cor.nome, indice]))('takes the tone of the avatar colour %s', (_nome, indice) => {
    expect(tomDoAvatar('Ana Silva', indice)).toBe(indice)
  })

  test.each([undefined, 8, -1])('falls back to the tone of the avatar drawn from the name when the colour is %s', (cor) => {
    const semCor = tomDoAvatar('Ana Silva')

    expect(semCor).toBeGreaterThanOrEqual(0)
    expect(semCor).toBeLessThan(4)
    expect(tomDoAvatar('Ana Silva', cor)).toBe(semCor)
  })
})
