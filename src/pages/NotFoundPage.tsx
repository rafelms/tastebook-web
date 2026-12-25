import { Link } from 'react-router'
import { TelaCheia } from '@/components/layout/TelaCheia'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <TelaCheia semCasca titulo="Página não encontrada" mensagem="Esse prato não está no cardápio.">
      <Button asChild variant="solido" className="min-h-13.5">
        <Link to="/">Voltar para o início</Link>
      </Button>
    </TelaCheia>
  )
}
