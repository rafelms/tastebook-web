import type { Session } from '@supabase/supabase-js'
import { createContext, useContext } from 'react'

export type EstadoAuth =
  | { status: 'carregando'; session: null }
  | { status: 'visitante'; session: null }
  | { status: 'logado'; session: Session }

export const AuthContext = createContext<EstadoAuth | null>(null)

export function useAuth(): EstadoAuth {
  const estado = useContext(AuthContext)
  if (!estado) {
    throw new Error('useAuth precisa estar dentro do AuthProvider')
  }
  return estado
}
