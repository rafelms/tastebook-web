import { describe, expect, it } from 'vitest'
import { chaveDoNome, errosDaLinha, lerNota } from './pratos'

describe('lerNota', () => {
  it.each([
    ['9,5', 95],
    ['9.5', 95],
    ['10', 100],
    ['10,0', 100],
    ['0', 0],
    ['0,1', 1],
    ['8,', 80],
    [' 7 ', 70],
    ['5,7', 57],
    ['', undefined],
    ['10,1', null],
    ['9,55', null],
    ['11', null],
    ['-1', null],
    [',5', null],
    ['nove', null],
  ])('reads "%s" as %s', (texto, decimos) => {
    expect(lerNota(texto)).toBe(decimos)
  })
})

describe('duplicate dish names', () => {
  it('ignores case, accents and extra spaces', () => {
    expect(chaveDoNome('  Açaí   na  Tigela ')).toBe(chaveDoNome('acai na tigela'))
    expect(chaveDoNome('Pão de queijo')).not.toBe(chaveDoNome('Pãodequeijo'))
  })

  it('marks the later row only', () => {
    const erros = errosDaLinha([
      { id: 1, nome: 'Tiramisù', nota: '' },
      { id: 2, nome: 'tiramisu ', nota: '' },
      { id: 3, nome: '', nota: '8' },
    ])

    expect(erros.map((erro) => erro.nome)).toEqual([undefined, 'Esse prato já está na lista.', 'Escreva o nome do prato.'])
  })
})
