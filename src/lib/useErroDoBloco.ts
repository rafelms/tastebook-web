import { useState } from 'react'

type ConsultaComErro = {
  data: unknown
  error: unknown
  errorUpdatedAt: number
  isFetching: boolean
  isFetchNextPageError?: boolean
}

export function useErroDoBloco({ data, error, errorUpdatedAt, isFetching, isFetchNextPageError }: ConsultaComErro) {
  const [ultimo, setUltimo] = useState<{ erro: unknown; em: number }>()

  if (error && ultimo?.em !== errorUpdatedAt) {
    setUltimo({ erro: error, em: errorUpdatedAt })
  }

  if (isFetchNextPageError) {
    return undefined
  }
  if (error) {
    return error
  }
  const tentandoDeNovo = isFetching && data === undefined && ultimo?.em === errorUpdatedAt
  return tentandoDeNovo ? ultimo.erro : undefined
}
