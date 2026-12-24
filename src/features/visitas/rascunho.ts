import { lerItem, type EstadoNovaVisita } from '@/lib/novaVisita'
import {
  apagarRascunho,
  descartarRascunhoQueNaoVale,
  escreverRascunho,
  lerRascunhoGuardado,
} from '@/lib/rascunhoDaVisita'
import { maximoDoNomeDoRestaurante } from '@/lib/restaurantes'
import { chaveDoNome, linhaVazia, maximoDaNota, maximoDePratos, maximoDoNomeDoPrato, type PratoPreenchido } from './pratos'

export const estrelasIniciais = 4
export const maximoDoComentario = 2000

export type ConteudoDaVisita = {
  restaurante: { id: string; nome: string } | null
  estrelas: number
  pratos: PratoPreenchido[]
  comentario: string
}

export type Rascunho = ConteudoDaVisita & {
  id: string
  entrada: string
}

export type RascunhoDevolvido = Rascunho & { completado: boolean }

const encerrados = new Set<string>()

export function novoId() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

const pratosPreenchidos = (pratos: PratoPreenchido[]) =>
  pratos.filter((prato) => !linhaVazia(prato)).map((prato) => `${prato.nome}|${prato.nota}`)

export function formularioSujo(conteudo: ConteudoDaVisita, idInicial: string | undefined, pratoInicial: string) {
  const pratos = pratosPreenchidos(conteudo.pratos)
  return (
    conteudo.comentario !== '' ||
    conteudo.estrelas !== estrelasIniciais ||
    conteudo.restaurante?.id !== idInicial ||
    pratos.join('\n') !== (pratoInicial ? `${pratoInicial}|` : '')
  )
}

function lerPrato(valor: unknown): PratoPreenchido | undefined {
  if (typeof valor !== 'object' || valor === null || !('nome' in valor) || !('nota' in valor)) {
    return undefined
  }
  const { nome, nota } = valor
  if (typeof nome !== 'string' || typeof nota !== 'string') {
    return undefined
  }
  return nome.length <= maximoDoNomeDoPrato && nota.length <= maximoDaNota ? { nome, nota } : undefined
}

function lerRascunho(usuario: string): Rascunho | undefined {
  descartarRascunhoQueNaoVale(usuario)
  const guardado = lerRascunhoGuardado()
  if (!guardado) {
    return undefined
  }
  const { id, entrada, restaurante, estrelas, pratos, comentario } = guardado
  const restauranteLido = restaurante === null ? null : lerItem(restaurante)
  const pratosLidos = Array.isArray(pratos) && pratos.length <= maximoDePratos ? pratos.map(lerPrato) : undefined
  if (
    typeof id !== 'string' ||
    typeof entrada !== 'string' ||
    restauranteLido === undefined ||
    (restauranteLido !== null && restauranteLido.nome.length > maximoDoNomeDoRestaurante) ||
    typeof estrelas !== 'number' ||
    ![1, 2, 3, 4, 5].includes(estrelas) ||
    !pratosLidos?.every((prato) => prato !== undefined) ||
    typeof comentario !== 'string' ||
    comentario.length > maximoDoComentario
  ) {
    apagarRascunho()
    return undefined
  }
  return { id, entrada, restaurante: restauranteLido, estrelas, pratos: pratosLidos, comentario }
}

function comOPrato(pratos: PratoPreenchido[], nome: string) {
  const chave = chaveDoNome(nome)
  if (pratos.some((prato) => chaveDoNome(prato.nome) === chave)) {
    return pratos
  }
  const novo = { nome, nota: '' }
  const vazio = pratos.findIndex(linhaVazia)
  if (vazio >= 0) {
    return pratos.map((prato, indice) => (indice === vazio ? novo : prato))
  }
  return pratos.length < maximoDePratos ? [...pratos, novo] : pratos
}

export function rascunhoParaDevolver(
  usuario: string,
  inicial: EstadoNovaVisita | undefined,
  entrada: string,
): RascunhoDevolvido | undefined {
  const rascunho = lerRascunho(usuario)
  if (!rascunho) {
    return undefined
  }
  const mesmaEntrada = rascunho.entrada === entrada
  const mesmoRestaurante = rascunho.restaurante?.id === inicial?.restaurante.id
  if (inicial && !mesmaEntrada && !mesmoRestaurante) {
    return undefined
  }
  const pratos = inicial?.prato && !mesmaEntrada ? comOPrato(rascunho.pratos, inicial.prato.nome) : rascunho.pratos
  const devolvido = { ...rascunho, pratos, completado: pratos !== rascunho.pratos }
  if (!formularioSujo(devolvido, inicial?.restaurante.id, inicial?.prato?.nome ?? '')) {
    apagarRascunho()
    return undefined
  }
  return devolvido
}

const resumo = ({ restaurante, estrelas, pratos, comentario }: ConteudoDaVisita) =>
  JSON.stringify([restaurante?.id, estrelas, pratosPreenchidos(pratos), comentario])

export function apagarRascunhoIgual(usuario: string, publicado: ConteudoDaVisita) {
  const guardado = lerRascunho(usuario)
  if (guardado && resumo(guardado) === resumo(publicado)) {
    apagarRascunho()
  }
}

export function assumirRascunho(idAnterior: string, id: string) {
  const guardado = lerRascunhoGuardado()
  if (guardado?.id === idAnterior) {
    escreverRascunho({ ...guardado, id })
  }
}

export function gravarRascunho(usuario: string, rascunho: Rascunho) {
  if (!encerrados.has(rascunho.id)) {
    escreverRascunho({ ...rascunho, usuario, salvoEm: Date.now() })
  }
}

export function descartarRascunho(id: string) {
  if (lerRascunhoGuardado()?.id === id) {
    apagarRascunho()
  }
}

export function encerrarRascunho(id: string) {
  encerrados.add(id)
  descartarRascunho(id)
}
