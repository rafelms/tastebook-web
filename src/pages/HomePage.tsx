import { Search } from 'lucide-react'
import { Link } from 'react-router'
import { TopoColorido } from '@/components/layout/TopoColorido'
import { Button } from '@/components/ui/button'
import { Feed } from '@/features/feed/Feed'

export function HomePage() {
  return (
    <div className="flex flex-col gap-7">
      <TopoColorido>
        <div className="mx-auto flex w-full max-w-[45rem] flex-col gap-4 lg:pt-6">
          <h1 className="mb-2 text-[length:min(2.875rem,17vw)] leading-none font-extrabold tracking-[-0.035em] lg:text-6xl">
            O que vamos provar hoje?
          </h1>
          <Link
            to="/buscar"
            className="vidro-sobre-cor flex min-h-14 items-center gap-3 rounded-full px-(--margem) py-2 wrap-anywhere transition-colors duration-200"
          >
            <Search aria-hidden="true" className="size-5 shrink-0" />
            Buscar restaurante
          </Link>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(7rem,100%),1fr))] gap-2">
            <Button asChild variant="solido" className="min-h-13 px-3 leading-tight">
              <Link to="/nova-visita">
                Registrar visita
              </Link>
            </Button>
            <Button asChild variant="contornoNoTopo" className="min-h-13 px-3 leading-tight">
              <Link to="/ranking">
                Ver ranking
              </Link>
            </Button>
          </div>
        </div>
      </TopoColorido>

      <div className="mx-auto w-full max-w-[45rem]">
        <Feed />
      </div>
    </div>
  )
}
