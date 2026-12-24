import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type RefObject } from 'react'
import { useLocation, useNavigationType } from 'react-router'
import { chaveDoFeed } from '@/lib/feed'
import { listarFeed } from './api'

const ausencia = 5 * 60_000
const folgaDoTopo = 16

const estaNoTopo = () => window.scrollY <= folgaDoTopo
const continuaVisivel = (titulo: HTMLElement | null) => (titulo?.getBoundingClientRect().bottom ?? 0) >= 0

type FeedNaTela = {
  data: unknown
  isError: boolean
  isFetching: boolean
  refetch: () => unknown
}

export function useAtualizarFeed(lista: FeedNaTela, tituloRef: RefObject<HTMLElement | null>) {
  const queryClient = useQueryClient()
  const location = useLocation()
  const tipoDeNavegacao = useNavigationType()
  const [erro, setErro] = useState<unknown>(null)
  const pedindoRef = useRef(false)
  const naTelaRef = useRef(true)
  const listaRef = useRef(lista)
  const chaveDaRotaRef = useRef(location.key)
  const { mutate, isPending } = useMutation({ mutationFn: () => listarFeed(undefined) })

  function atualizar() {
    const atual = listaRef.current
    if (atual.data === undefined) {
      if (atual.isError && !atual.isFetching) {
        void atual.refetch()
      }
      return
    }
    if (pedindoRef.current) {
      return
    }
    pedindoRef.current = true
    mutate(undefined, {
      onSuccess: async (pagina) => {
        setErro(null)
        if (!continuaVisivel(tituloRef.current)) {
          return
        }
        await queryClient.cancelQueries({ queryKey: chaveDoFeed })
        if (naTelaRef.current) {
          queryClient.setQueryData(chaveDoFeed, { pages: [pagina], pageParams: [undefined] })
        }
      },
      onError: setErro,
      onSettled: () => {
        pedindoRef.current = false
      },
    })
  }

  const atualizarRef = useRef(atualizar)
  useEffect(() => {
    listaRef.current = lista
    atualizarRef.current = atualizar
  })

  useEffect(() => {
    naTelaRef.current = true
    return () => {
      naTelaRef.current = false
    }
  }, [])

  useEffect(() => {
    if (chaveDaRotaRef.current === location.key) {
      return
    }
    chaveDaRotaRef.current = location.key
    if (tipoDeNavegacao !== 'POP') {
      window.scrollTo(0, 0)
      atualizarRef.current()
    }
  }, [location.key, tipoDeNavegacao])

  useEffect(() => {
    let ocultoEm: number | undefined
    function aoMudarAVisibilidade() {
      if (document.visibilityState === 'hidden') {
        ocultoEm = Date.now()
        return
      }
      if (ocultoEm !== undefined && Date.now() - ocultoEm >= ausencia && estaNoTopo()) {
        atualizarRef.current()
      }
      ocultoEm = undefined
    }
    document.addEventListener('visibilitychange', aoMudarAVisibilidade)
    return () => document.removeEventListener('visibilitychange', aoMudarAVisibilidade)
  }, [])

  return { erro, atualizando: isPending, atualizar: () => atualizarRef.current() }
}
