const numero = String.raw`-?\d+(?:[.,]\d+)?`
const parComEspaco = new RegExp(String.raw`^\(?\s*(${numero})\s*[,;]\s+(${numero})\s*\)?$`)
const parComPonto = /^\(?\s*(-?\d+\.\d+)\s*[,;]\s*(-?\d+\.\d+)\s*\)?$/

function arrumar(texto: string) {
  return texto.replaceAll('−', '-').trim()
}

export function lerCoordenada(texto: string, limite: number) {
  const limpo = arrumar(texto).replace(',', '.')
  if (!/^-?\d+(\.\d+)?$/.test(limpo)) {
    return undefined
  }
  const valor = Number(limpo)
  return Math.abs(valor) <= limite ? valor : undefined
}

export function lerPar(texto: string): [string, string] | undefined {
  const limpo = arrumar(texto.replace(/\s/g, ' '))
  const [, latitude, longitude] = parComEspaco.exec(limpo) ?? parComPonto.exec(limpo) ?? []
  return latitude && longitude ? [latitude, longitude] : undefined
}

export function textoDaCoordenada(valor: number | undefined) {
  return valor === undefined ? '' : valor.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 15 })
}
