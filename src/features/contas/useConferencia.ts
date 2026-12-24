import { useEffect, useRef } from 'react'
import { useEspera } from '@/lib/espera'
import { focarConteudo } from '@/lib/foco'
import { useErroDoBloco } from '@/lib/useErroDoBloco'
import { useAuth } from './authContext'
import { useMeuPerfil } from './hooks'

export function useConferencia() {
  const { status } = useAuth()
  const logado = status === 'logado'
  const meuPerfil = useMeuPerfil(logado)
  const ultimoErro = useErroDoBloco(meuPerfil)
  const erro = logado && meuPerfil.data === undefined ? ultimoErro : undefined
  const conferindo = status === 'carregando' || (logado && meuPerfil.data === undefined && !erro)
  const tentouDeNovoRef = useRef(false)
  useEspera(conferindo, true)

  useEffect(() => {
    if (tentouDeNovoRef.current && meuPerfil.data !== undefined) {
      tentouDeNovoRef.current = false
      focarConteudo()
    }
  }, [meuPerfil.data])

  return {
    status,
    perfil: logado ? meuPerfil.data : undefined,
    conferindo,
    erro,
    tentando: meuPerfil.isFetching,
    tentarDeNovo: () => {
      tentouDeNovoRef.current = true
      void meuPerfil.refetch()
    },
  }
}
