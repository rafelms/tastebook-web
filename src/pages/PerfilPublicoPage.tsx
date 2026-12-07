import { useParams } from 'react-router'
import { PerfilPublico } from '@/features/contas/PerfilPublico'

export function PerfilPublicoPage() {
  const { username = '' } = useParams()
  return <PerfilPublico key={username} username={username} />
}
