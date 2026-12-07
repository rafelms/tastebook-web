import { Link } from 'react-router'

export function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
      <h1 className="text-2xl font-extrabold">Página não encontrada</h1>
      <Link className="font-semibold text-brasa underline" to="/">
        Voltar para o início
      </Link>
    </main>
  )
}
