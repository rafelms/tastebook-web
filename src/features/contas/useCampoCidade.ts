import { useState } from 'react'
import type { Cidade } from './api'
import { normalizarTexto } from './validacao'

export function nomeDaCidade(cidade: Cidade) {
  return [cidade.name, cidade.state].filter(Boolean).join(', ')
}

export type CampoCidade = {
  cidade: Cidade | null
  texto: string
  pendente: boolean
  escolher: (cidade: Cidade | null) => void
  digitar: (texto: string) => void
}

export function useCampoCidade(inicial: Cidade | null = null): CampoCidade {
  const [cidade, setCidade] = useState<Cidade | null>(inicial)
  const [texto, setTexto] = useState(inicial ? nomeDaCidade(inicial) : '')

  return {
    cidade,
    texto,
    pendente: cidade === null && texto.trim() !== '',
    escolher(nova) {
      setCidade(nova)
      setTexto(nova ? nomeDaCidade(nova) : '')
    },
    digitar(novoTexto) {
      setCidade(null)
      setTexto(normalizarTexto(novoTexto))
    },
  }
}
