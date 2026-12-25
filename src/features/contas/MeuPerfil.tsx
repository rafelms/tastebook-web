import { CircleAlert, CircleCheck, LogOut, Pencil } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { Alert } from '@/components/ui/alert'
import { tomDoAvatar } from '@/components/ui/avatar-cores'
import { Button } from '@/components/ui/button'
import type { Perfil } from './api'
import { mensagemDoErroDeLogin } from './authApi'
import { EditarPerfilForm } from './EditarPerfilForm'
import { useSair } from './hooks'
import { PerfilCabecalho } from './PerfilCabecalho'
import { Spinner } from '@/components/ui/spinner'
import { cn } from '@/lib/utils'
import { coluna, formaDoPerfil } from './formato'

const tempoDoAviso = 4000

export function MeuPerfil({ perfil }: { perfil: Perfil }) {
  const [editando, setEditando] = useState(false)
  const [aviso, setAviso] = useState('')
  const editarRef = useRef<HTMLButtonElement>(null)
  const sair = useSair()

  useEffect(() => {
    if (!aviso) {
      return
    }
    const timer = window.setTimeout(() => setAviso(''), tempoDoAviso)
    return () => window.clearTimeout(timer)
  }, [aviso])

  function fecharEdicao(mensagem: string) {
    setEditando(false)
    setAviso(mensagem)
    requestAnimationFrame(() => editarRef.current?.focus())
  }

  return (
    <>
      <TopoColorido tom={tomDoAvatar(perfil.displayName ?? perfil.username ?? '', perfil.avatarColor)} classeDaForma={formaDoPerfil}>
        <div className="mx-auto w-full max-w-[40rem] lg:pt-6">
          <PerfilCabecalho perfil={perfil}>
            {!editando && (
              <div className="flex flex-wrap gap-3">
                <Button ref={editarRef} variant="topo" onClick={() => setEditando(true)}>
                  <Pencil aria-hidden="true" />
                  Editar perfil
                </Button>
                <Button variant="ghostNoTopo" onClick={() => sair.mutate()} disabled={sair.isPending}>
                  {sair.isPending ? <Spinner antes={<LogOut aria-hidden="true" />} /> : <LogOut aria-hidden="true" />}
                  {sair.isPending ? 'Saindo…' : 'Sair'}
                </Button>
              </div>
            )}
          </PerfilCabecalho>
        </div>
      </TopoColorido>

      <div role="status" aria-live="polite" className={cn(coluna, 'empty:hidden')}>
        {aviso && (
          <Alert variant="success">
            <CircleCheck aria-hidden="true" />
            <p>{aviso}</p>
          </Alert>
        )}
      </div>

      {sair.isError && (
        <Alert role="alert" variant="destructive" className={coluna}>
          <CircleAlert aria-hidden="true" />
          <p>{mensagemDoErroDeLogin(sair.error)}</p>
        </Alert>
      )}

      {editando && (
        <div className={coluna}>
          <EditarPerfilForm
            perfil={perfil}
            onCancelar={() => fecharEdicao('')}
            onSalvo={() => fecharEdicao('Perfil atualizado.')}
          />
        </div>
      )}
    </>
  )
}
