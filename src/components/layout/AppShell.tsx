import { useRef, type ReactNode } from 'react'
import { Link, Outlet } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { cn } from '@/lib/utils'
import { BottomNav } from './BottomNav'
import { SideNav } from './SideNav'

export function AppShell({ semBarraInferior = false, children }: { semBarraInferior?: boolean; children?: ReactNode }) {
  const conteudoRef = useRef<HTMLElement>(null)

  return (
    <div data-casca className="group/casca min-h-dvh">
      <a
        href="#conteudo"
        onClick={(evento) => {
          evento.preventDefault()
          conteudoRef.current?.setAttribute('tabindex', '-1')
          conteudoRef.current?.focus({ preventScroll: true })
          conteudoRef.current?.scrollIntoView?.()
        }}
        className="sr-only z-50 rounded-full bg-card px-4 py-3 font-semibold text-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:px-4 focus:py-3 focus:outline-3 focus:outline-offset-0 focus:outline-foreground"
      >
        Pular para o conteúdo
      </a>
      <SideNav />
      <header className="flex items-center justify-between px-(--margem) pt-[max(1.25rem,env(safe-area-inset-top))] group-has-[[data-slot=topo]]/casca:absolute group-has-[[data-slot=topo]]/casca:inset-x-0 group-has-[[data-slot=topo]]/casca:top-0 group-has-[[data-slot=topo]]/casca:z-10 group-has-[[data-slot=topo]]/casca:text-topo-texto group-has-[[data-slot=topo]]/casca:[--ring:var(--topo-texto)] group-has-[[data-voltar-fixo]]/casca:justify-end group-has-[[data-voltar-fixo]]/casca:px-4 group-has-[[data-voltar-fixo]]/casca:pt-[max(0.75rem,env(safe-area-inset-top))] group-has-[[data-slot=topo]]/casca:[&_svg]:text-current group-has-[[data-voltar-fixo]]/casca:[&_[data-slot=nome-da-marca]]:hidden group-has-[[data-voltar-fixo]]/casca:[&>a]:my-0 group-has-[[data-voltar-fixo]]/casca:[&>a]:relative group-has-[[data-voltar-fixo]]/casca:[&>a]:top-0.5 group-has-[[data-voltar-fixo]]/casca:[&>a]:size-11 group-has-[[data-voltar-fixo]]/casca:[&>a]:items-center group-has-[[data-voltar-fixo]]/casca:[&>a]:justify-center group-has-[[data-voltar-fixo]]/casca:[&>a]:pt-0 lg:hidden">
        <Link to="/" aria-label="Tastebook, início" className="-my-1 flex min-h-11 items-start rounded-full pt-1">
          <Logo />
        </Link>
      </header>
      <main
        id="conteudo"
        ref={conteudoRef}
        onBlur={(evento) => {
          if (evento.target === evento.currentTarget) {
            evento.currentTarget.removeAttribute('tabindex')
          }
        }}
        className={cn('px-(--margem) pt-6 outline-none lg:pt-10 lg:pb-12 lg:pl-[calc(16rem+2.5rem)] lg:pr-10', semBarraInferior ? 'pb-36' : 'pb-32')}
      >
        {children ?? <Outlet />}
      </main>
      {!semBarraInferior && <BottomNav />}
    </div>
  )
}
