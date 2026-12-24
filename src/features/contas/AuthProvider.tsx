import type { Session } from '@supabase/supabase-js'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { comentariosAbertos } from '@/lib/comentariosAbertos'
import { descartarEnviosQueNaoValem } from '@/lib/enviosSemConfirmacao'
import { descartarRascunhoQueNaoVale } from '@/lib/rascunhoDaVisita'
import { supabase } from '@/lib/supabase'
import { AuthContext, type EstadoAuth } from './authContext'

const semUsuario = Symbol('sem-usuario')

function estadoDa(session: Session | null): EstadoAuth {
  return session ? { status: 'logado', session } : { status: 'visitante', session: null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [estado, setEstado] = useState<EstadoAuth>({ status: 'carregando', session: null })
  const usuarioAtual = useRef<string | undefined | typeof semUsuario>(semUsuario)

  useEffect(() => {
    let ativo = true

    function aplicar(session: Session | null) {
      if (!ativo) {
        return
      }
      const id = session?.user.id
      if (usuarioAtual.current !== semUsuario && usuarioAtual.current !== id) {
        queryClient.clear()
        comentariosAbertos.clear()
      }
      usuarioAtual.current = id
      descartarRascunhoQueNaoVale(id)
      descartarEnviosQueNaoValem(id)
      setEstado(estadoDa(session))
    }

    supabase.auth
      .getSession()
      .then(({ data }) => aplicar(data.session))
      .catch(() => aplicar(null))

    const { data } = supabase.auth.onAuthStateChange((_evento, session) => aplicar(session))

    return () => {
      ativo = false
      data.subscription.unsubscribe()
    }
  }, [queryClient])

  return <AuthContext value={estado}>{children}</AuthContext>
}
