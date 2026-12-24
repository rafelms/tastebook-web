import { createContext, useContext, useEffect } from 'react'

export type Registrar = (conferencia: boolean) => () => void

export const EsperaContext = createContext<Registrar>(() => () => {})

export function useEspera(ativa: boolean, conferencia = false) {
  const registrar = useContext(EsperaContext)

  useEffect(() => (ativa ? registrar(conferencia) : undefined), [ativa, conferencia, registrar])
}
