import { describe, expect, it } from 'vitest'
import type { ItemDeImportacao } from './candidatos'
import { camposQueFaltam, dividirEmLotes, lerArquivoDeImportacao, textoDoAviso, textoDoMotivo, textoDoQueFalta } from './candidatos'

function item(indice: number, extra: Partial<ItemDeImportacao> = {}): ItemDeImportacao {
  return {
    source: 'overture',
    sourceId: `local-${indice}`,
    name: `Local ${indice}`,
    cityId: 1721000,
    cuisineId: 17,
    lat: -10.18,
    lng: -48.33,
    confidence: 0.9,
    ...extra,
  }
}

function arquivo(items: unknown[], extra: Record<string, unknown> = {}) {
  return JSON.stringify({ release: '2026-12-16.0', geradoEm: '2026-12-29T10:00:00Z', items, ...extra })
}

describe('lerArquivoDeImportacao', () => {
  it('reads a valid file with release, date and items', () => {
    const resultado = lerArquivoDeImportacao(arquivo([item(1), item(2)]))

    expect(resultado).toEqual({
      ok: true,
      arquivo: { release: '2026-12-16.0', geradoEm: '2026-12-29T10:00:00Z', items: [item(1), item(2)] },
    })
  })

  it('refuses an empty file without a message about JSON', () => {
    expect(lerArquivoDeImportacao('   ')).toEqual({ ok: false, motivo: 'O arquivo está vazio. Escolha o arquivo de importação de locais.' })
  })

  it('refuses text that is not JSON', () => {
    expect(lerArquivoDeImportacao('<html>')).toMatchObject({ ok: false, motivo: expect.stringContaining('não é um JSON válido') })
  })

  it('refuses another format, with or without the required keys', () => {
    expect(lerArquivoDeImportacao('[1, 2]')).toMatchObject({ ok: false, motivo: expect.stringContaining('formato de importação') })
    expect(lerArquivoDeImportacao(JSON.stringify({ items: [item(1)] }))).toMatchObject({ ok: false, motivo: expect.stringContaining('release') })
  })

  it('refuses a file without release', () => {
    expect(lerArquivoDeImportacao(arquivo([item(1)], { release: '  ' }))).toMatchObject({ ok: false, motivo: expect.stringContaining('release') })
  })

  it('refuses a file with no items', () => {
    expect(lerArquivoDeImportacao(arquivo([]))).toEqual({ ok: false, motivo: 'O arquivo não tem nenhum local para importar.' })
  })

  it('names the first item that does not match the format and sends nothing', () => {
    const ruim = { ...item(2), cityId: 'Palmas' }

    expect(lerArquivoDeImportacao(arquivo([item(1), ruim]))).toEqual({
      ok: false,
      motivo: 'O local 2 do arquivo não está no formato esperado. Nada foi enviado.',
    })
  })

  it('accepts a missing or null address, neighborhood and postal code', () => {
    const leitura = lerArquivoDeImportacao(arquivo([item(1, { address: null as unknown as string, postalCode: undefined })]))

    expect(leitura.ok).toBe(true)
  })
})

describe('dividirEmLotes', () => {
  it('sends at most 25 items in each batch', () => {
    const itens = Array.from({ length: 60 }, (_, indice) => item(indice))
    const resultado = dividirEmLotes(itens)

    expect(resultado.ok).toBe(true)
    if (resultado.ok) {
      expect(resultado.lotes.map((lote) => lote.length)).toEqual([25, 25, 10])
      expect(resultado.lotes.flat()).toEqual(itens)
    }
  })

  it('closes a batch before its body passes 16 KB', () => {
    const grande = 'x'.repeat(1000)
    const itens = Array.from({ length: 20 }, (_, indice) => item(indice, { name: grande }))
    const resultado = dividirEmLotes(itens)

    expect(resultado.ok).toBe(true)
    if (resultado.ok) {
      expect(resultado.lotes.length).toBeGreaterThan(1)
      for (const lote of resultado.lotes) {
        expect(new TextEncoder().encode(JSON.stringify({ items: lote })).length).toBeLessThanOrEqual(16 * 1024)
      }
      expect(resultado.lotes.flat()).toEqual(itens)
    }
  })

  it('refuses one item that alone is bigger than a batch can carry', () => {
    const enorme = item(3, { name: 'x'.repeat(17 * 1024) })

    expect(dividirEmLotes([item(1), enorme])).toEqual({ ok: false, motivo: 'O local 2 é grande demais para enviar.' })
  })
})

describe('motivos e avisos', () => {
  it('explains each failure reason in Portuguese', () => {
    expect(textoDoMotivo({ id: 'a', reason: 'not_found' })).toBe('Este local não existe mais. Atualize a lista.')
    expect(textoDoMotivo({ id: 'a', reason: 'invalid_status' })).toBe('Este local já não está na situação necessária. Atualize a lista.')
    expect(textoDoMotivo({ id: 'a', reason: 'duplicate' })).toBe('Já existe um restaurante com este nome e endereço na cidade.')
    expect(textoDoMotivo({ id: 'a', reason: 'internal_error' })).toBe('Não foi possível salvar este local. Tente de novo.')
  })

  it('names the missing fields in missing_data', () => {
    expect(textoDoMotivo({ id: 'a', reason: 'missing_data', missingFields: ['address'] })).toBe('Falta o endereço.')
    expect(textoDoMotivo({ id: 'a', reason: 'missing_data', missingFields: ['neighborhood', 'postalCode'] })).toBe('Faltam o bairro e o CEP.')
  })

  it('gives one text for each warning', () => {
    expect(textoDoAviso('same_name_in_city')).toBe('Já existe um restaurante com este nome na cidade.')
    expect(textoDoAviso('same_name_and_address_in_city')).toBe('Já existe um restaurante com este nome e endereço.')
    expect(textoDoAviso('same_name_candidate')).toBe('Outro local pendente tem este mesmo nome na cidade.')
  })

  it('lists what a candidate still lacks', () => {
    expect(camposQueFaltam({ address: 'Quadra 1', neighborhood: '', postalCode: undefined })).toEqual(['bairro', 'CEP'])
    expect(camposQueFaltam({ address: 'Quadra 1', neighborhood: 'Centro', postalCode: '77001000' })).toEqual([])
    expect(textoDoQueFalta(['bairro', 'CEP'])).toBe('Faltam o bairro e o CEP')
    expect(textoDoQueFalta(['endereço'])).toBe('Falta o endereço')
    expect(textoDoQueFalta([])).toBeUndefined()
  })
})
