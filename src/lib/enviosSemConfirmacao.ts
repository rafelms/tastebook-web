import { dentroDaValidade } from '@/lib/rascunhoDaVisita'

const chave = 'tastebook:envios-sem-confirmacao'
const ouvintes = new Set<() => void>()

type Envio = { id: string; usuario: string; restaurante: string; em: number }

export function textoDosEnvios() {
  try {
    return window.localStorage.getItem(chave) ?? ''
  } catch {
    return ''
  }
}

function lerEnvio(valor: unknown): Envio | undefined {
  if (typeof valor !== 'object' || valor === null || !('id' in valor) || !('usuario' in valor) || !('restaurante' in valor) || !('em' in valor)) {
    return undefined
  }
  const { id, usuario, restaurante, em } = valor
  if (typeof id !== 'string' || typeof usuario !== 'string' || typeof restaurante !== 'string' || typeof em !== 'number') {
    return undefined
  }
  return id && restaurante && dentroDaValidade(em) ? { id, usuario, restaurante, em } : undefined
}

function lerEnvios(texto = textoDosEnvios()): Envio[] {
  try {
    const lido: unknown = JSON.parse(texto)
    return Array.isArray(lido) ? lido.map(lerEnvio).filter((envio) => envio !== undefined) : []
  } catch {
    return []
  }
}

function guardar(envios: Envio[]) {
  try {
    if (envios.length > 0) {
      window.localStorage.setItem(chave, JSON.stringify(envios))
    } else {
      window.localStorage.removeItem(chave)
    }
  } catch {
    return
  }
  ouvintes.forEach((ouvinte) => ouvinte())
}

export function assinarEnvios(ouvinte: () => void) {
  ouvintes.add(ouvinte)
  window.addEventListener('storage', ouvinte)
  return () => {
    ouvintes.delete(ouvinte)
    window.removeEventListener('storage', ouvinte)
  }
}

export function temEnvioSemConfirmacao(texto: string, usuario: string, restaurante: string, envioNoAr?: string) {
  return lerEnvios(texto).some((envio) => envio.usuario === usuario && envio.restaurante === restaurante && envio.id !== envioNoAr)
}

export function marcarEnvio(usuario: string, id: string, restaurante: string) {
  guardar([...lerEnvios(), { id, usuario, restaurante, em: Date.now() }])
}

export function desmarcarEnvio(id: string) {
  guardar(lerEnvios().filter((envio) => envio.id !== id))
}

export function desmarcarRestaurante(usuario: string, restaurante: string) {
  guardar(lerEnvios().filter((envio) => envio.usuario !== usuario || envio.restaurante !== restaurante))
}

export function descartarEnviosQueNaoValem(usuario?: string) {
  if (textoDosEnvios()) {
    guardar(lerEnvios().filter((envio) => usuario === undefined || envio.usuario === usuario))
  }
}

export function apagarEnvios() {
  guardar([])
}
