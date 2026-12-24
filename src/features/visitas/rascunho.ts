import { lerItem, type EstadoNovaVisita } from '@/lib/novaVisita'
import {
  apagarRascunho,
  descartarRascunhoQueNaoVale,
  escreverRascunho,
  lerRascunhoGuardado,
} from '@/lib/rascunhoDaVisita'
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
  semConfirmacao: string | null
}

const encerrados = new Set<string>()

export function novoIdDeRascunho() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`
}

export function formularioSujo(conteudo: ConteudoDaVisita, idInicial: string | undefined, pratoInicial: string) {
  const pratos = conteudo.pratos.filter((prato) => !linhaVazia(prato)).map((prato) => `${prato.nome}|${prato.nota}`)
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
  const { id, entrada, semConfirmacao, restaurante, estrelas, pratos, comentario } = guardado
  const restauranteLido = restaurante === null ? null : lerItem(restaurante)
  const pratosLidos = Array.isArray(pratos) && pratos.length <= maximoDePratos ? pratos.map(lerPrato) : undefined
  if (
    typeof id !== 'string' ||
    typeof entrada !== 'string' ||
    (semConfirmacao !== null && typeof semConfirmacao !== 'string') ||
    restauranteLido === undefined ||
    typeof estrelas !== 'number' ||
    ![1, 2, 3, 4, 5].includes(estrelas) ||
    !pratosLidos?.every((prato) => prato !== undefined) ||
    typeof comentario !== 'string' ||
    comentario.length > maximoDoComentario
  ) {
    apagarRascunho()
    return undefined
  }
  return { id, entrada, semConfirmacao, restaurante: restauranteLido, estrelas, pratos: pratosLidos, comentario }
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

export function rascunhoParaDevolver(usuario: string, inicial: EstadoNovaVisita | undefined, entrada: string) {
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
  const devolvido = { ...rascunho, pratos }
  const temOQueDevolver =
    devolvido.semConfirmacao !== null || formularioSujo(devolvido, inicial?.restaurante.id, inicial?.prato?.nome ?? '')
  return temOQueDevolver ? devolvido : undefined
}

export function gravarRascunho(usuario: string, rascunho: Rascunho, preenchido: boolean) {
  if (!encerrados.has(rascunho.id)) {
    escreverRascunho({ ...rascunho, preenchido, usuario, salvoEm: Date.now() })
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

export function desfazerMarcaDoEnvio(id: string, marcaAnterior: string | null) {
  const guardado = lerRascunhoGuardado()
  if (guardado?.id !== id) {
    return
  }
  if (marcaAnterior === null && guardado.preenchido === false) {
    apagarRascunho()
  } else {
    escreverRascunho({ ...guardado, semConfirmacao: marcaAnterior })
  }
}
