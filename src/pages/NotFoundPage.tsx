import { Link } from 'react-router'
import { BrandMark } from '@/components/brand/BrandMark'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <BrandMark className="h-16 w-auto text-brand" />
      <h1 className="text-3xl font-bold tracking-tight">Página não encontrada</h1>
      <p className="text-muted-foreground">Esse prato não está no cardápio.</p>
      <Button asChild>
        <Link to="/">Voltar para o início</Link>
      </Button>
    </main>
  )
}
