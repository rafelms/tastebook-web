import { useOutletContext } from 'react-router'

export type ContextoDaEquipe = {
  avisar: (aviso: string) => void
  onSemPermissao: () => void
}

export function useEquipe() {
  return useOutletContext<ContextoDaEquipe>()
}
