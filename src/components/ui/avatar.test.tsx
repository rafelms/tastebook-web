import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar } from './avatar'

describe('Avatar', () => {
  it('shows up to two initials', () => {
    const { container } = render(<Avatar nome="ana maria ribeiro" />)
    expect(container).toHaveTextContent('AM')
  })

  it('uses the chosen color when one is given', () => {
    const { container } = render(<Avatar nome="Ana" cor={4} />)
    expect(container.firstChild).toHaveClass('bg-primary')
  })

  it('falls back to a color from the name when the chosen one does not exist', () => {
    const { container } = render(<Avatar nome="Ana" cor={42} />)
    expect(container.firstChild).not.toHaveClass('bg-primary')
    expect(container.firstChild?.textContent).toBe('A')
  })
})
