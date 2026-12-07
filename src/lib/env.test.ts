import { describe, expect, it } from 'vitest'
import { readEnv } from './env'

describe('readEnv', () => {
  it('returns the trimmed value', () => {
    expect(readEnv('VITE_API_URL', { VITE_API_URL: ' http://localhost:8080 ' })).toBe('http://localhost:8080')
  })

  it('throws when the variable is missing or blank', () => {
    expect(() => readEnv('VITE_API_URL', {})).toThrow('VITE_API_URL')
    expect(() => readEnv('VITE_API_URL', { VITE_API_URL: '  ' })).toThrow('VITE_API_URL')
  })
})
