import { vi } from 'vitest'

type Metodo = 'GET' | 'POST' | 'PATCH'

export type Chamada = {
  params?: { path?: Record<string, string>; query?: Record<string, unknown> }
  body?: unknown
}

type Resposta = { status: number; body?: unknown }
type Tratador = Resposta | ((chamada: Chamada) => Resposta | Promise<Resposta>)

const tratadores = new Map<string, Tratador>()

export function aoChamar(metodo: Metodo, caminho: string, tratador: Tratador) {
  tratadores.set(`${metodo} ${caminho}`, tratador)
}

export function limparApi() {
  tratadores.clear()
  aoChamar('GET', '/api/feed', { status: 200, body: { items: [] } })
}

function responder(metodo: Metodo, caminho: string, chamada: Chamada = {}) {
  const tratador = tratadores.get(`${metodo} ${caminho}`)
  if (!tratador) {
    throw new Error(`Chamada sem simulação: ${metodo} ${caminho}`)
  }
  return Promise.resolve(typeof tratador === 'function' ? tratador(chamada) : tratador).then(({ status, body }) => {
    const response = { status, ok: status >= 200 && status < 300 } as Response
    return response.ok ? { data: body, response } : { error: body, response }
  })
}

export const api = {
  GET: vi.fn((caminho: string, chamada?: Chamada) => responder('GET', caminho, chamada)),
  POST: vi.fn((caminho: string, chamada?: Chamada) => responder('POST', caminho, chamada)),
  PATCH: vi.fn((caminho: string, chamada?: Chamada) => responder('PATCH', caminho, chamada)),
}
