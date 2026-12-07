import { Link } from 'react-router'
import { BrandMark } from '@/components/brand/BrandMark'
import { Button } from '@/components/ui/button'

type EmBrevePageProps = {
  titulo: string
}

export function EmBrevePage({ titulo }: EmBrevePageProps) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
      <BrandMark className="h-16 w-auto text-brand" />
      <h1 className="text-3xl font-bold tracking-tight">{titulo}</h1>
      <p className="text-muted-foreground">Essa parte do Tastebook está sendo preparada.</p>
      <Button asChild variant="outline">
        <Link to="/">Voltar para o início</Link>
      </Button>
    </div>
  )
}
