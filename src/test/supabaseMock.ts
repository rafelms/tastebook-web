import type { AuthChangeEvent, Session } from '@supabase/supabase-js'
import { vi } from 'vitest'

type Ouvinte = (evento: AuthChangeEvent, sessao: Session | null) => void

let sessaoAtual: Session | null = null
const ouvintes = new Set<Ouvinte>()

export const sessaoFalsa = {
  access_token: 'token-de-teste',
  refresh_token: 'refresh-de-teste',
  expires_in: 3600,
  token_type: 'bearer',
  user: { id: 'usuario-1', email: 'ana@exemplo.com' },
} as unknown as Session

export function mudarSessao(sessao: Session | null) {
  sessaoAtual = sessao
  ouvintes.forEach((ouvinte) => ouvinte(sessao ? 'SIGNED_IN' : 'SIGNED_OUT', sessao))
}

export const supabase = {
  auth: {
    getSession: vi.fn(async () => ({ data: { session: sessaoAtual }, error: null })),
    onAuthStateChange: vi.fn((ouvinte: Ouvinte) => {
      ouvintes.add(ouvinte)
      return { data: { subscription: { unsubscribe: () => ouvintes.delete(ouvinte) } } }
    }),
    signInWithPassword: vi.fn(async (_credenciais: unknown): Promise<{ data: object; error: unknown }> => {
      mudarSessao(sessaoFalsa)
      return { data: {}, error: null }
    }),
    signInWithOAuth: vi.fn(async (_opcoes: unknown): Promise<{ data: object; error: unknown }> => ({ data: {}, error: null })),
    signUp: vi.fn(async (_cadastro: unknown): Promise<{ data: object; error: unknown }> => ({ data: {}, error: null })),
    signOut: vi.fn(async (_opcoes?: unknown): Promise<{ error: unknown }> => {
      mudarSessao(null)
      return { error: null }
    }),
  },
}

export function prepararSessao(sessao: Session | null) {
  sessaoAtual = sessao
  ouvintes.clear()
  vi.clearAllMocks()
}
