import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar } from './avatar'

describe('Avatar', () => {
  it('shows up to two initials', () => {
    const { container } = render(<Avatar nome="ana maria ribeiro" />)
    expect(container).toHaveTextContent('AM')
  })
})
