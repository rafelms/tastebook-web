import { describe, expect, it } from 'vitest'
import { formatNota } from './format'

describe('formatNota', () => {
  it('uses a comma and one decimal place', () => {
    expect(formatNota(9.5)).toBe('9,5')
    expect(formatNota(8)).toBe('8,0')
    expect(formatNota(4.75)).toBe('4,8')
  })
})
