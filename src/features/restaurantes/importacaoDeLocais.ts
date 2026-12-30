import { useEffect, useRef, useState } from 'react'
import { ApiError, mensagemDoErro } from '@/lib/apiError'
import { importarCandidatos } from './api'
import { dividirEmLotes, type ArquivoDeImportacao, type ItemDeImportacao } from './candidatos'

export const esperaPadraoDoLimite = 60

export type StatusDaImportacao = 'enviando' | 'esperando' | 'parando' | 'parado' | 'falhou' | 'concluido'

export type Importacao = {
  status: StatusDaImportacao
  release: string
  total: number
  enviados: number
  recebidos: number
  criados: number
  ignorados: number
  lotes: ItemDeImportacao[][]
  proximo: number
  motivo?: string
  esperaSegundos?: number
}

type Espera = { cancelar: () => void }
type Controle = { para: boolean; espera?: Espera }

function esperar(milissegundos: number, controle: Controle) {
  return new Promise<void>((resolver) => {
    const timer = window.setTimeout(resolver, milissegundos)
    controle.espera = {
      cancelar: () => {
        window.clearTimeout(timer)
        resolver()
      },
    }
  }).finally(() => {
    controle.espera = undefined
  })
}

function semPermissao(erro: unknown) {
  return erro instanceof ApiError && erro.status === 403
}

export function useImportacaoDeLocais(aoAlterarALista: () => void, onSemPermissao: () => void) {
  const [importacao, setImportacao] = useState<Importacao>()
  const controleRef = useRef<Controle>({ para: false })
  const ativaRef = useRef(false)

  async function rodar(inicial: Importacao) {
    if (ativaRef.current) {
      return
    }
    ativaRef.current = true
    controleRef.current.para = false
    let estado: Importacao = { ...inicial, status: 'enviando', motivo: undefined, esperaSegundos: undefined }
    setImportacao(estado)

    while (estado.proximo < estado.lotes.length) {
      if (controleRef.current.para) {
        estado = { ...estado, status: 'parado' }
        break
      }
      const lote = estado.lotes[estado.proximo] ?? []
      try {
        const resposta = await importarCandidatos(lote)
        estado = {
          ...estado,
          proximo: estado.proximo + 1,
          enviados: estado.enviados + lote.length,
          recebidos: estado.recebidos + (resposta.received ?? 0),
          criados: estado.criados + (resposta.created ?? 0),
          ignorados: estado.ignorados + (resposta.ignored ?? 0),
          status: controleRef.current.para ? 'parando' : 'enviando',
        }
        setImportacao(estado)
      } catch (erro) {
        if (erro instanceof ApiError && erro.status === 429) {
          if (controleRef.current.para) {
            estado = { ...estado, status: 'parado', esperaSegundos: undefined }
            break
          }
          const segundos = erro.esperaEmSegundos ?? esperaPadraoDoLimite
          estado = { ...estado, status: 'esperando', esperaSegundos: segundos }
          setImportacao(estado)
          await esperar(segundos * 1000, controleRef.current)
          if (controleRef.current.para) {
            estado = { ...estado, status: 'parado', esperaSegundos: undefined }
            break
          }
          estado = { ...estado, status: 'enviando', esperaSegundos: undefined }
          setImportacao(estado)
          continue
        }
        if (semPermissao(erro)) {
          onSemPermissao()
        }
        estado = { ...estado, status: 'falhou', motivo: mensagemDoErro(erro) }
        break
      }
    }

    if (estado.status !== 'falhou' && estado.status !== 'parado' && estado.proximo >= estado.lotes.length) {
      estado = { ...estado, status: 'concluido' }
    }
    setImportacao(estado)
    ativaRef.current = false
    if (estado.enviados > 0) {
      aoAlterarALista()
    }
  }

  function iniciar(arquivo: ArquivoDeImportacao) {
    const divisao = dividirEmLotes(arquivo.items)
    if (!divisao.ok) {
      setImportacao({
        status: 'falhou',
        release: arquivo.release,
        total: arquivo.items.length,
        enviados: 0,
        recebidos: 0,
        criados: 0,
        ignorados: 0,
        lotes: [],
        proximo: 0,
        motivo: divisao.motivo,
      })
      return
    }
    void rodar({
      status: 'enviando',
      release: arquivo.release,
      total: arquivo.items.length,
      enviados: 0,
      recebidos: 0,
      criados: 0,
      ignorados: 0,
      lotes: divisao.lotes,
      proximo: 0,
    })
  }

  function parar() {
    controleRef.current.para = true
    controleRef.current.espera?.cancelar()
    setImportacao((atual) => (atual && (atual.status === 'enviando' || atual.status === 'esperando') ? { ...atual, status: 'parando' } : atual))
  }

  function continuar() {
    if (importacao && (importacao.status === 'parado' || importacao.status === 'falhou') && importacao.lotes.length > 0) {
      void rodar(importacao)
    }
  }

  function fechar() {
    if (!ativaRef.current) {
      setImportacao(undefined)
    }
  }

  useEffect(() => {
    const controle = controleRef.current
    return () => {
      controle.para = true
      controle.espera?.cancelar()
    }
  }, [])

  const ocupada = importacao !== undefined && (importacao.status === 'enviando' || importacao.status === 'esperando' || importacao.status === 'parando')

  return { importacao, iniciar, parar, continuar, fechar, ocupada }
}
