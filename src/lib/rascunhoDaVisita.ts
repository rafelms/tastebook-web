const chave = 'tastebook:rascunho-da-visita'
const validade = 24 * 60 * 60 * 1000
const toleranciaDoRelogio = 5 * 60 * 1000

export function apagarRascunho() {
  try {
    window.localStorage.removeItem(chave)
  } catch {
    return
  }
}

export function lerRascunhoGuardado(): Record<string, unknown> | undefined {
  try {
    const texto = window.localStorage.getItem(chave)
    if (texto === null) {
      return undefined
    }
    const lido: unknown = JSON.parse(texto)
    if (typeof lido === 'object' && lido !== null) {
      return { ...lido }
    }
  } catch {
    apagarRascunho()
    return undefined
  }
  apagarRascunho()
  return undefined
}

export function escreverRascunho(dados: Record<string, unknown>) {
  try {
    window.localStorage.setItem(chave, JSON.stringify(dados))
  } catch {
    apagarRascunho()
  }
}

export function dentroDaValidade(salvoEm: unknown) {
  if (typeof salvoEm !== 'number') {
    return false
  }
  const idade = Date.now() - salvoEm
  return idade >= -toleranciaDoRelogio && idade <= validade
}

export function descartarRascunhoQueNaoVale(usuario?: string) {
  const guardado = lerRascunhoGuardado()
  if (guardado && ((usuario !== undefined && guardado.usuario !== usuario) || !dentroDaValidade(guardado.salvoEm))) {
    apagarRascunho()
  }
}
