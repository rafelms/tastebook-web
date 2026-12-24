export const maximoDePratos = 20
export const maximoDoNomeDoPrato = 80
export const maximoDaNota = 4

export type PratoPreenchido = { nome: string; nota: string }
export type LinhaDePrato = PratoPreenchido & { id: number }

export function lerNota(texto: string): number | null | undefined {
  const limpo = texto.trim()
  if (!limpo) {
    return undefined
  }
  const partes = /^(\d{1,2})(?:[.,](\d)?)?$/.exec(limpo)
  if (!partes) {
    return null
  }
  const decimos = Number(partes[1]) * 10 + Number(partes[2] ?? 0)
  return decimos <= 100 ? decimos : null
}

export function chaveDoNome(nome: string) {
  return nome
    .normalize('NFD')
    .replace(/[\p{Mn}\u200B-\u200F\u2060\uFEFF\u00AD]/gu, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

export function linhaVazia(linha: PratoPreenchido) {
  return !linha.nome.trim() && !linha.nota.trim()
}

export function errosDaLinha(linhas: LinhaDePrato[]) {
  const vistos = new Set<string>()
  return linhas.map((linha) => {
    const chave = chaveDoNome(linha.nome)
    const repetido = chave !== '' && vistos.has(chave)
    vistos.add(chave)
    return {
      nome: repetido ? 'Esse prato já está na lista.' : !chave && linha.nota.trim() ? 'Escreva o nome do prato.' : undefined,
      nota: lerNota(linha.nota) === null ? 'Use uma nota de 0 a 10, com uma casa.' : undefined,
      repetido,
    }
  })
}
