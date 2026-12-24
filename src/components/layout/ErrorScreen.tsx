import { CircleAlert } from 'lucide-react'
import type { ReactNode } from 'react'

type ErrorScreenProps = {
  titulo: string
  mensagem: ReactNode
  children?: ReactNode
}

export function ErrorScreen({ titulo, mensagem, children }: ErrorScreenProps) {
  return (
    <main id="conteudo" className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <CircleAlert aria-hidden="true" className="size-12 text-destructive" />
      <h1 className="text-3xl font-bold tracking-tight">{titulo}</h1>
      <p role="alert" className="text-muted-foreground">
        {mensagem}
      </p>
      {children && <div className="flex flex-wrap justify-center gap-3">{children}</div>}
    </main>
  )
}
