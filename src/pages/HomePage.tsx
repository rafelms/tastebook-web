import { PenLine, Search, Trophy } from 'lucide-react'
import { Link } from 'react-router'
import { Feed } from '@/features/feed/Feed'

export function HomePage() {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <h1 className="text-4xl leading-tight font-bold tracking-tight">
        O que vamos <em className="font-bold text-brand-text">provar hoje?</em>
      </h1>

      <Link
        to="/buscar"
        className="flex h-14 items-center gap-3 rounded-full border border-input bg-card px-5 text-muted-foreground transition-colors duration-200 hover:bg-secondary"
      >
        <Search aria-hidden="true" className="size-5" />
        Buscar restaurante
      </Link>

      <div className="grid grid-cols-2 gap-3">
        <Link
          to="/nova-visita"
          className="flex min-h-36 flex-col justify-between rounded-2xl bg-linear-to-t from-primary to-brand p-4 text-primary-foreground transition-opacity duration-200 hover:opacity-95"
        >
          <PenLine aria-hidden="true" className="size-7" />
          <span className="text-xl leading-snug font-bold">Registrar visita</span>
        </Link>
        <Link
          to="/ranking"
          className="flex min-h-36 flex-col justify-between rounded-2xl bg-nav p-4 text-nav-foreground transition-opacity duration-200 hover:opacity-95"
        >
          <Trophy aria-hidden="true" className="size-7 text-mustard dark:text-brand" />
          <span className="text-xl leading-snug font-bold">Ver ranking</span>
        </Link>
      </div>

      <Feed />
    </div>
  )
}
