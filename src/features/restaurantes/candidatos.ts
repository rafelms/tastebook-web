import type { components } from '@/api/schema'

export type Candidato = components['schemas']['CandidateResponse']
export type ItemDeImportacao = components['schemas']['CandidateRequest']
export type FalhaDoLote = components['schemas']['CandidateFailureResponse']
export type SituacaoDoCandidato = NonNullable<Candidato['status']>
export type ArquivoDeImportacao = { release: string; geradoEm: string; items: ItemDeImportacao[] }

export const tamanhoDoLoteEmItens = 25
export const tamanhoMaximoDoLoteEmBytes = 16 * 1024
export const limiteDaSelecao = 50
export const tamanhoDaPaginaDeCandidatos = 20

const codificador = new TextEncoder()

function ehRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor)
}

function ehTextoOpcional(valor: unknown) {
  return valor === undefined || valor === null || typeof valor === 'string'
}

function ehItemValido(item: unknown): item is ItemDeImportacao {
  return (
    ehRegistro(item) &&
    item.source === 'overture' &&
    typeof item.sourceId === 'string' &&
    item.sourceId.trim() !== '' &&
    typeof item.name === 'string' &&
    item.name.trim() !== '' &&
    Number.isInteger(item.cityId) &&
    Number.isInteger(item.cuisineId) &&
    typeof item.lat === 'number' &&
    typeof item.lng === 'number' &&
    typeof item.confidence === 'number' &&
    ehTextoOpcional(item.address) &&
    ehTextoOpcional(item.neighborhood) &&
    ehTextoOpcional(item.postalCode)
  )
}

type LeituraDoArquivo = { ok: true; arquivo: ArquivoDeImportacao } | { ok: false; motivo: string }

export function lerArquivoDeImportacao(texto: string): LeituraDoArquivo {
  if (texto.trim() === '') {
    return { ok: false, motivo: 'O arquivo está vazio. Escolha o arquivo de importação de locais.' }
  }
  let dados: unknown
  try {
    dados = JSON.parse(texto)
  } catch {
    return { ok: false, motivo: 'Este arquivo não é um JSON válido. Escolha o arquivo de importação de locais.' }
  }
  if (!ehRegistro(dados) || typeof dados.release !== 'string' || typeof dados.geradoEm !== 'string' || !Array.isArray(dados.items)) {
    return { ok: false, motivo: 'Este arquivo não está no formato de importação de locais. Ele precisa de release, geradoEm e items.' }
  }
  if (dados.release.trim() === '') {
    return { ok: false, motivo: 'O arquivo não informa a release. Gere o arquivo de novo.' }
  }
  if (dados.items.length === 0) {
    return { ok: false, motivo: 'O arquivo não tem nenhum local para importar.' }
  }
  const indice = dados.items.findIndex((item) => !ehItemValido(item))
  if (indice >= 0) {
    return { ok: false, motivo: `O local ${indice + 1} do arquivo não está no formato esperado. Nada foi enviado.` }
  }
  return { ok: true, arquivo: { release: dados.release, geradoEm: dados.geradoEm, items: dados.items as ItemDeImportacao[] } }
}

function tamanhoDoCorpo(lote: ItemDeImportacao[]) {
  return codificador.encode(JSON.stringify({ items: lote })).length
}

function loteCabe(lote: ItemDeImportacao[]) {
  return lote.length <= tamanhoDoLoteEmItens && tamanhoDoCorpo(lote) <= tamanhoMaximoDoLoteEmBytes
}

type DivisaoEmLotes = { ok: true; lotes: ItemDeImportacao[][] } | { ok: false; motivo: string }

export function dividirEmLotes(itens: ItemDeImportacao[]): DivisaoEmLotes {
  const lotes: ItemDeImportacao[][] = []
  let atual: ItemDeImportacao[] = []
  for (const [indice, item] of itens.entries()) {
    const tentativa = [...atual, item]
    if (loteCabe(tentativa)) {
      atual = tentativa
      continue
    }
    if (atual.length === 0 || !loteCabe([item])) {
      return { ok: false, motivo: `O local ${indice + 1} é grande demais para enviar.` }
    }
    lotes.push(atual)
    atual = [item]
  }
  if (atual.length > 0) {
    lotes.push(atual)
  }
  return { ok: true, lotes }
}

export type CampoQueFalta = 'endereço' | 'bairro' | 'CEP'

export function camposQueFaltam(candidato: Pick<Candidato, 'address' | 'neighborhood' | 'postalCode'>): CampoQueFalta[] {
  const faltas: CampoQueFalta[] = []
  if (!candidato.address?.trim()) {
    faltas.push('endereço')
  }
  if (!candidato.neighborhood?.trim()) {
    faltas.push('bairro')
  }
  if (!candidato.postalCode?.trim()) {
    faltas.push('CEP')
  }
  return faltas
}

function enumerar(itens: string[]) {
  if (itens.length <= 1) {
    return itens.join('')
  }
  return `${itens.slice(0, -1).join(', ')} e ${itens.at(-1)}`
}

export function camposDaFaltaParaApi(faltas: CampoQueFalta[]) {
  return faltas.map((campo) => (campo === 'endereço' ? 'address' : campo === 'bairro' ? 'neighborhood' : 'postalCode'))
}

export function textoDoQueFalta(faltas: CampoQueFalta[]) {
  if (faltas.length === 0) {
    return undefined
  }
  const artigo = faltas.length === 1 ? 'Falta' : 'Faltam'
  return `${artigo} ${enumerar(faltas.map((campo) => (campo === 'CEP' ? 'o CEP' : `o ${campo}`)))}`
}

const camposDaApi: Record<string, CampoQueFalta> = { address: 'endereço', neighborhood: 'bairro', postalCode: 'CEP' }

export function textoDoMotivo(falha: FalhaDoLote): string {
  switch (falha.reason) {
    case 'not_found':
      return 'Este local não existe mais. Atualize a lista.'
    case 'invalid_status':
      return 'Este local já não está na situação necessária. Atualize a lista.'
    case 'missing_data': {
      const campos = (falha.missingFields ?? []).map((campo) => camposDaApi[campo]).filter((campo): campo is CampoQueFalta => campo !== undefined)
      const texto = textoDoQueFalta(campos)
      return texto ? `${texto}.` : 'Faltam dados deste local.'
    }
    case 'duplicate':
      return 'Já existe um restaurante com este nome e endereço na cidade.'
    case 'internal_error':
      return 'Não foi possível salvar este local. Tente de novo.'
    default:
      return 'Não foi possível concluir este local.'
  }
}

export function textoDoAviso(aviso: NonNullable<Candidato['warnings']>[number]) {
  switch (aviso) {
    case 'same_name_in_city':
      return 'Já existe um restaurante com este nome na cidade.'
    case 'same_name_and_address_in_city':
      return 'Já existe um restaurante com este nome e endereço.'
    case 'same_name_candidate':
      return 'Outro local pendente tem este mesmo nome na cidade.'
  }
}
