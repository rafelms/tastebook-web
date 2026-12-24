import { useCallback, useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router'
import { AvisoFixo } from '@/components/ui/aviso-fixo'
import { useAtualizarMeuPerfil } from '@/features/contas/hooks'
import type { ContextoDaEquipe } from './useEquipe'

const tempoDoAviso = 4000

export function EquipeLayout() {
  const [aviso, setAviso] = useState<{ id: number; texto: string }>()
  const avisar = useCallback((texto: string) => setAviso((atual) => ({ id: (atual?.id ?? 0) + 1, texto })), [])
  const atualizarPerfil = useAtualizarMeuPerfil()
  const onSemPermissao = useCallback(() => void atualizarPerfil(), [atualizarPerfil])
  const { pathname } = useLocation()
  const [rota, setRota] = useState(pathname)

  if (rota !== pathname) {
    setRota(pathname)
    if (pathname !== '/equipe/restaurantes') {
      setAviso(undefined)
    }
  }

  useEffect(() => {
    if (!aviso) {
      return
    }
    const timer = window.setTimeout(() => setAviso(undefined), tempoDoAviso)
    return () => window.clearTimeout(timer)
  }, [aviso])

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <AvisoFixo texto={aviso?.texto} chave={aviso?.id} />
      <Outlet context={{ avisar, onSemPermissao } satisfies ContextoDaEquipe} />
    </div>
  )
}
