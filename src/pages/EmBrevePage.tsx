import { Link } from 'react-router'
import { TelaCheia } from '@/components/layout/TelaCheia'
import { Button } from '@/components/ui/button'

type EmBrevePageProps = {
  titulo: string
}

export function EmBrevePage({ titulo }: EmBrevePageProps) {
  return (
    <TelaCheia titulo={titulo} mensagem="Essa parte do Tastebook está sendo preparada.">
      <Button asChild variant="solido" className="min-h-13.5">
        <Link to="/">Voltar para o início</Link>
      </Button>
    </TelaCheia>
  )
}
