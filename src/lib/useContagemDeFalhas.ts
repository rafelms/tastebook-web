import { useState } from 'react'

export function useContagemDeFalhas(carregando: boolean) {
  const [anterior, setAnterior] = useState(carregando)
  const [falhas, setFalhas] = useState(0)

  if (anterior !== carregando) {
    setAnterior(carregando)
    if (!carregando) {
      setFalhas(falhas + 1)
    }
  }

  return falhas
}
