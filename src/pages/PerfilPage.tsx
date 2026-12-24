import { SeletorDeTema } from '@/components/layout/SeletorDeTema'
import { MeuPerfil } from '@/features/contas/MeuPerfil'
import { PerfilSkeleton } from '@/features/contas/PerfilSkeleton'
import { useMeuPerfil } from '@/features/contas/hooks'

export function PerfilPage() {
  const { data } = useMeuPerfil()
  return (
    <div className="flex flex-col gap-6">
      {data ? <MeuPerfil perfil={data} /> : <PerfilSkeleton />}
      <div className="mx-auto w-full max-w-xl">
        <SeletorDeTema />
      </div>
    </div>
  )
}
