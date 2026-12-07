import { PenLine, Search, Trophy } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { Input } from '@/components/ui/input'
import { FeedFilters } from '@/features/feed/FeedFilters'
import { FeedPostCard } from '@/features/feed/FeedPostCard'
import type { FiltroFeed } from '@/features/feed/types'
import { TopSemanaCard } from '@/features/ranking/TopSemanaCard'
import { feedPostsMock } from '@/mocks/feedPosts'
import { topSemanaMock } from '@/mocks/topSemana'

export function HomePage() {
  const [filtro, setFiltro] = useState<FiltroFeed>('todos')

  return (
    <div className="mx-auto grid max-w-5xl grid-cols-1 gap-10 xl:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
        <h1 className="text-4xl leading-tight font-bold tracking-tight">
          O que vamos <em className="font-bold text-brand-text">provar hoje?</em>
        </h1>

        <search className="relative">
          <label htmlFor="busca" className="sr-only">
            Buscar restaurante, prato ou pessoa
          </label>
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-5 size-5 -translate-y-1/2 text-muted-foreground" />
          <Input id="busca" type="search" placeholder="Restaurante, prato ou pessoa" className="h-14 pl-13" />
        </search>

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

        <section aria-labelledby="feed-titulo" className="flex flex-col gap-4">
          <h2 id="feed-titulo" className="text-xl font-bold">
            Da sua mesa para a galera
          </h2>
          <FeedFilters ativo={filtro} onChange={setFiltro} />
          {feedPostsMock.map((post) => (
            <FeedPostCard key={post.id} post={post} />
          ))}
        </section>
      </div>

      <aside aria-label="Destaques" className="hidden xl:block">
        <div className="sticky top-10">
          <TopSemanaCard itens={topSemanaMock} />
        </div>
      </aside>
    </div>
  )
}
