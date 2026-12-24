import { Link } from 'react-router'
import { nomeDaPessoa, type Pessoa } from '@/lib/pessoa'

export function LinkDePessoa({ pessoa }: { pessoa: Pessoa | null | undefined }) {
  if (!pessoa?.username) {
    return <span>{nomeDaPessoa(pessoa)}</span>
  }
  return (
    <Link to={`/u/${pessoa.username}`} className="-my-2.5 inline-block min-h-11 max-w-full min-w-0 rounded-sm py-2.5 wrap-anywhere hover:underline">
      {nomeDaPessoa(pessoa)}
    </Link>
  )
}
