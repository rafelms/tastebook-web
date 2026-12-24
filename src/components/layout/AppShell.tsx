import { useRef, type ReactNode } from 'react'
import { Link, Outlet } from 'react-router'
import { Logo } from '@/components/brand/Logo'
import { cn } from '@/lib/utils'
import { BottomNav } from './BottomNav'
import { SideNav } from './SideNav'

export function AppShell({ semBarraInferior = false, children }: { semBarraInferior?: boolean; children?: ReactNode }) {
  const conteudoRef = useRef<HTMLElement>(null)

  return (
    <div className="min-h-dvh">
      <a
        href="#conteudo"
        onClick={(evento) => {
          evento.preventDefault()
          conteudoRef.current?.setAttribute('tabindex', '-1')
          conteudoRef.current?.focus({ preventScroll: true })
          conteudoRef.current?.scrollIntoView?.()
        }}
        className="sr-only z-50 rounded-full bg-primary px-4 py-3 font-semibold text-primary-foreground focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Pular para o conteúdo
      </a>
      <SideNav />
      <header className="flex items-center justify-between px-5 pt-[max(1.25rem,env(safe-area-inset-top))] lg:hidden">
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
        className={cn('px-5 pt-6 outline-none lg:pt-10 lg:pb-12 lg:pl-[calc(16rem+2.5rem)] lg:pr-10', semBarraInferior ? 'pb-36' : 'pb-32')}
      >
        {children ?? <Outlet />}
      </main>
      {!semBarraInferior && <BottomNav />}
    </div>
  )
}
