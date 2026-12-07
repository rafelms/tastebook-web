import { MeuPerfil } from '@/features/contas/MeuPerfil'
import { PerfilSkeleton } from '@/features/contas/PerfilSkeleton'
import { useMeuPerfil } from '@/features/contas/hooks'

export function PerfilPage() {
  const { data } = useMeuPerfil()
  return data ? <MeuPerfil perfil={data} /> : <PerfilSkeleton />
}
