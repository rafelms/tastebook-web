import { useState } from 'react'

export function useSelectComOpcoes(temOpcoes: boolean) {
  const [aberto, setAberto] = useState(false)
  return {
    open: aberto && temOpcoes,
    onOpenChange: (proxima: boolean) => setAberto(proxima && temOpcoes),
  }
}
