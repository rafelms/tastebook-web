import { describe, expect, it } from 'vitest'
import { tempoRelativo } from './tempo'

const agora = new Date(2026, 11, 23, 14, 0)
const em = (...partes: [number, number, number, number, number]) => new Date(...partes).toISOString()

describe('tempoRelativo', () => {
  it.each([
    [em(2026, 11, 23, 14, 0), 'agora'],
    [em(2026, 11, 24, 9, 0), 'agora'],
    [em(2026, 11, 23, 13, 35), 'há 25 min'],
    [em(2026, 11, 23, 12, 0), 'há 2 h'],
    [em(2026, 11, 22, 23, 0), 'ontem'],
    [em(2026, 11, 20, 14, 0), 'há 3 dias'],
    [em(2026, 2, 12, 14, 0), '12 de mar.'],
    [em(2025, 2, 12, 14, 0), '12 de mar. de 2025'],
  ])('writes %s as "%s"', (data, esperado) => {
    expect(tempoRelativo(data, agora)).toBe(esperado)
  })

  it('prefers minutes just after midnight', () => {
    expect(tempoRelativo(em(2026, 11, 22, 23, 59), new Date(2026, 11, 23, 0, 1))).toBe('há 2 min')
  })
})
